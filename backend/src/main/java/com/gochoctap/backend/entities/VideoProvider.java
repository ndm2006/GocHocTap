package com.gochoctap.backend.entities;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;

public enum VideoProvider {
  YOUTUBE,
  VIMEO;

  private static final Pattern YOUTUBE_ID = Pattern.compile("[A-Za-z0-9_-]{11}");
  private static final Pattern VIMEO_ID = Pattern.compile("[0-9]{1,16}");

  public String normalizeUrl(String value) {
    try {
      URI uri = URI.create(value.strip());
      if (!"https".equalsIgnoreCase(uri.getScheme())
          || uri.getHost() == null
          || uri.getUserInfo() != null
          || uri.getPort() != -1) {
        return null;
      }

      String host = uri.getHost().toLowerCase(Locale.ROOT);
      String path = uri.getRawPath();
      String id = null;
      if (this == YOUTUBE) {
        if ("youtu.be".equals(host)) {
          id = path.substring(1);
        } else if ("youtube.com".equals(host)
            || "www.youtube.com".equals(host)
            || "m.youtube.com".equals(host)) {
          if (path.equals("/watch") && uri.getRawQuery() != null) {
            id =
                java.util.Arrays.stream(uri.getRawQuery().split("&"))
                    .filter(parameter -> parameter.startsWith("v="))
                    .map(parameter -> parameter.substring(2))
                    .findFirst()
                    .orElse(null);
          } else if (path.startsWith("/embed/") || path.startsWith("/shorts/")) {
            id = path.substring(path.lastIndexOf('/') + 1);
          }
        }
        return id != null && YOUTUBE_ID.matcher(id).matches()
            ? "https://www.youtube.com/watch?v=" + id
            : null;
      }

      if ("vimeo.com".equals(host) || "www.vimeo.com".equals(host)) {
        id = path.substring(1);
      } else if ("player.vimeo.com".equals(host) && path.startsWith("/video/")) {
        id = path.substring("/video/".length());
      }
      return id != null && VIMEO_ID.matcher(id).matches() ? "https://vimeo.com/" + id : null;
    } catch (IllegalArgumentException | IndexOutOfBoundsException ex) {
      return null;
    }
  }

  @JsonValue
  public String toJson() {
    return name().toLowerCase();
  }

  @JsonCreator
  public static VideoProvider fromJson(String value) {
    return VideoProvider.valueOf(value.toUpperCase());
  }
}
