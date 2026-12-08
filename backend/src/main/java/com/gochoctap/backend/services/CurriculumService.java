package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.LessonSummaryResponse;
import com.gochoctap.backend.dtos.ModuleResponse;
import com.gochoctap.backend.entities.ModuleEntity;
import com.gochoctap.backend.repositories.LessonCompletionRepository;
import com.gochoctap.backend.repositories.ModuleRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CurriculumService {

  private final ModuleRepository moduleRepo;
  private final LessonCompletionRepository completionRepo;

  public CurriculumService(ModuleRepository moduleRepo, LessonCompletionRepository completionRepo) {
    this.moduleRepo = moduleRepo;
    this.completionRepo = completionRepo;
  }

  @Transactional(readOnly = true)
  public List<ModuleResponse> getModulesWithLessons(Long courseId, Long userId) {
    List<ModuleEntity> modules = moduleRepo.findByCourseIdOrderByOrderAsc(courseId);
    List<Long> completedLessonIds =
        userId == null
            ? List.of()
            : completionRepo.findCompletedLessonIdsByUserIdAndCourseId(userId, courseId);
    Set<Long> completedSet = new HashSet<>(completedLessonIds);

    return modules.stream()
        .map(
            m -> {
              List<LessonSummaryResponse> lessons =
                  m.getLessons().stream()
                      .map(
                          l ->
                              new LessonSummaryResponse(
                                  l.getId(),
                                  l.getTitle(),
                                  l.getType(),
                                  l.getOrder(),
                                  completedSet.contains(l.getId())))
                      .toList();
              return new ModuleResponse(m.getId(), m.getTitle(), m.getOrder(), lessons);
            })
        .toList();
  }
}
