package com.mipueblo.api.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import java.io.IOException;
import java.util.Base64;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MediaService {
  private final Cloudinary cloudinary;

  public MediaService(@Value("${app.cloudinary.url:}") String cloudinaryUrl) {
    this.cloudinary =
        (cloudinaryUrl != null && !cloudinaryUrl.isBlank()) ? new Cloudinary(cloudinaryUrl) : null;
  }

  /**
   * Sube a Cloudinary si CLOUDINARY_URL está configurado; si no, hace fallback seguro a Base64.
   */
  public Map<String, String> uploadImage(MultipartFile file, String folder) throws IOException {
    if (cloudinary != null) {
      Map<?, ?> result =
          cloudinary.uploader().upload(
              file.getBytes(),
              ObjectUtils.asMap("folder", "mipueblo/" + folder, "resource_type", "image"));
      return Map.of(
          "url", String.valueOf(result.get("secure_url")),
          "provider", "cloudinary");
    }

    String contentType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
    String base64 = Base64.getEncoder().encodeToString(file.getBytes());
    return Map.of(
        "url", "data:" + contentType + ";base64," + base64,
        "provider", "base64-fallback");
  }
}
