package com.mipueblo.api.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import java.io.IOException;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MediaService {
  private static final long MAX_BYTES = 5L * 1024L * 1024L; // 5 MB
  private static final Set<String> ALLOWED_MIME =
      Set.of("image/jpeg", "image/png", "image/webp");

  private final Cloudinary cloudinary;

  public MediaService(@Value("${app.cloudinary.url:}") String cloudinaryUrl) {
    this.cloudinary =
        (cloudinaryUrl != null && !cloudinaryUrl.isBlank()) ? new Cloudinary(cloudinaryUrl) : null;
  }

  private void validateImageBytes(MultipartFile file) throws IOException {
    if (file == null || file.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Archivo vacío.");
    }
    if (file.getSize() > MAX_BYTES) {
      throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La imagen supera los 5 MB permitidos.");
    }
    String mime = file.getContentType();
    if (mime == null || !ALLOWED_MIME.contains(mime.toLowerCase())) {
      throw new ResponseStatusException(
          HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo se permiten imágenes JPG, PNG o WEBP.");
    }

    byte[] bytes = file.getBytes();
    if (bytes.length < 12) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Archivo de imagen corrupto.");
    }

    boolean isJpeg = (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
    boolean isPng = (bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47;
    boolean isWebp = bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
        && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';

    if (!isJpeg && !isPng && !isWebp) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Firma binaria no válida: el archivo no es una imagen real.");
    }
  }

  public Map<String, String> uploadImage(MultipartFile file, String folder) throws IOException {
    validateImageBytes(file);
    String safeFolder = (folder == null ? "general" : folder.replaceAll("[^a-zA-Z0-9_-]", ""));
    if (safeFolder.isBlank()) safeFolder = "general";

    if (cloudinary != null) {
      Map<?, ?> result =
          cloudinary.uploader().upload(
              file.getBytes(),
              ObjectUtils.asMap("folder", "mipueblo/" + safeFolder, "resource_type", "image"));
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
