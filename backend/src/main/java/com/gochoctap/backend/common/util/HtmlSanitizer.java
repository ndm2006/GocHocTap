package com.gochoctap.backend.common.util;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Cleaner;
import org.jsoup.safety.Safelist;

public final class HtmlSanitizer {
  private static final Safelist CUSTOM_SAFELIST =
      Safelist.relaxed()
          .removeTags("img")
          .addTags("span", "div", "s", "del", "strike", "input", "math-field")
          .addAttributes(":all", "class", "data-content-type", "data-level", "data-text-alignment")
          .addAttributes(":all", "data-background-color", "data-text-color", "data-checked")
          .addAttributes(":all", "style")
          .addAttributes("ol", "start")
          .addAttributes("input", "checked")
          .addEnforcedAttribute("input", "type", "checkbox")
          .addEnforcedAttribute("input", "disabled", "disabled")
          .addAttributes("math-field", "read-only")
          .removeProtocols("a", "href", "ftp", "mailto")
          .addEnforcedAttribute("a", "rel", "nofollow noopener noreferrer");

  private HtmlSanitizer() {}

  public static String sanitize(String rawHtml) {
    Document dirty = Jsoup.parseBodyFragment(rawHtml, "");
    Document clean = new Cleaner(CUSTOM_SAFELIST).clean(dirty);
    for (var element : clean.select("[style]")) {
      String allowedStyle =
          java.util.Arrays.stream(element.attr("style").split(";"))
              .map(String::strip)
              .filter(HtmlSanitizer::isSafeStyle)
              .collect(java.util.stream.Collectors.joining("; "));
      if (allowedStyle.isEmpty()) {
        element.removeAttr("style");
      } else {
        element.attr("style", allowedStyle);
      }
    }
    clean.outputSettings(new Document.OutputSettings().prettyPrint(false));
    return clean.body().html();
  }

  private static boolean isSafeStyle(String declaration) {
    return declaration.matches("text-align\\s*:\\s*(left|right|center|justify)")
        || declaration.matches(
            "(?:background-color|color)\\s*:\\s*(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+|rgba?\\([\\d., %]+\\))");
  }
}
