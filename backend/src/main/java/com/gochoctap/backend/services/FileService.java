package com.gochoctap.backend.services;

import com.gochoctap.backend.entities.File;
import com.gochoctap.backend.repositories.FileRepository;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.apache.tika.Tika;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FileService {
  private static final Logger log = LoggerFactory.getLogger(FileService.class);
  private static final long MAX_FILE_BYTES = 50L * 1024 * 1024;
  private static final long MAX_THUMBNAIL_BYTES = 5L * 1024 * 1024;
  private static final Map<String, String> MIME_BY_EXTENSION =
      Map.of(
          "png",
          "image/png",
          "jpg",
          "image/jpeg",
          "jpeg",
          "image/jpeg",
          "webp",
          "image/webp",
          "gif",
          "image/gif",
          "pdf",
          "application/pdf",
          "txt",
          "text/plain",
          "zip",
          "application/zip");
  private static final Set<String> THUMBNAIL_EXTENSIONS =
      Set.of("png", "jpg", "jpeg", "webp", "gif");

  private final FileRepository fileRepository;
  private final Path uploadLocation;
  private final Tika tika = new Tika();

  public FileService(
      FileRepository fileRepository, @Value("${app.upload-dir:./uploads}") String uploadDir) {
    this.fileRepository = fileRepository;
    this.uploadLocation = Path.of(uploadDir).toAbsolutePath().normalize();
  }

  @Transactional
  public File saveToLocalDisk(Long userId, MultipartFile file, boolean thumbnail) {
    if (file.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
    }
    if (file.getSize() > (thumbnail ? MAX_THUMBNAIL_BYTES : MAX_FILE_BYTES)) {
      throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds size limit");
    }

    String originalFilename = file.getOriginalFilename();
    if (originalFilename == null
        || originalFilename.isBlank()
        || originalFilename.length() > 255
        || originalFilename.indexOf('/') >= 0
        || originalFilename.indexOf('\\') >= 0
        || originalFilename.codePoints().anyMatch(Character::isISOControl)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid filename");
    }
    int extensionStart = originalFilename.lastIndexOf('.');
    String extension =
        extensionStart < 1
            ? ""
            : originalFilename.substring(extensionStart + 1).toLowerCase(Locale.ROOT);
    String contentType = MIME_BY_EXTENSION.get(extension);
    if (contentType == null || (thumbnail && !THUMBNAIL_EXTENSIONS.contains(extension))) {
      throw new ResponseStatusException(
          HttpStatus.UNSUPPORTED_MEDIA_TYPE, "File extension not allowed");
    }

    try (InputStream stream = file.getInputStream()) {
      if (!contentType.equals(tika.detect(stream))) {
        throw new ResponseStatusException(
            HttpStatus.UNSUPPORTED_MEDIA_TYPE, "File contents do not match extension");
      }
    } catch (IOException error) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Could not read the uploaded file", error);
    }

    String secureFilename = UUID.randomUUID().toString();
    Path targetPath = uploadLocation.resolve(secureFilename);
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCompletion(int status) {
            if (status == STATUS_ROLLED_BACK) deleteFromDisk(targetPath);
          }
        });
    try {
      Files.createDirectories(uploadLocation);
      file.transferTo(targetPath);
    } catch (IOException error) {
      throw new ResponseStatusException(
          HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the uploaded file", error);
    }
    return fileRepository.save(
        new File(userId, "local", secureFilename, contentType, originalFilename, file.getSize()));
  }

  public Path resolveFilePath(String providerValue) {
    Path filePath = uploadLocation.resolve(providerValue).normalize();
    if (!uploadLocation.equals(filePath.getParent())
        || !Files.isRegularFile(filePath, LinkOption.NOFOLLOW_LINKS)) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found on disk");
    }
    return filePath;
  }

  public Resource asResource(File file) {
    if ("bundled".equals(file.getProvider())
        && "bang-chi-tieu-mau.csv".equals(file.getProviderValue())) {
      return new ClassPathResource("sample-materials/bang-chi-tieu-mau.csv");
    }
    return new FileSystemResource(resolveFilePath(file.getProviderValue()));
  }

  void delete(File file) {
    fileRepository.delete(file);
    if (!"local".equals(file.getProvider())) return;
    Path path = uploadLocation.resolve(file.getProviderValue());
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCommit() {
            deleteFromDisk(path);
          }
        });
  }

  private void deleteFromDisk(Path path) {
    try {
      Files.deleteIfExists(path);
    } catch (IOException error) {
      log.warn("Could not remove stored file {}", path.getFileName(), error);
    }
  }
}
