/**
 * mediaService.js
 * Cloudinary 이미지 업로드 및 이미지 URL 처리를 담당하는 미디어 서비스 계층.
 * (unsigned upload preset 사용 - API Secret은 클라이언트에 두지 않습니다)
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  const CLOUDINARY = {
    cloudName: "q8rxunmg",
    uploadPreset: "gallery-board",
  };
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  const UPLOAD_TIMEOUT_MS = 60 * 1000; // 60초

  // 오프라인 환경이나 이미지 로드 실패 시 표시할 인라인 SVG 폴백
  const FALLBACK_IMAGE_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
        <rect width="800" height="600" fill="#eef0f4"/>
        <circle cx="320" cy="240" r="36" fill="#cbd5e1"/>
        <path d="M160 440 L310 290 L430 400 L520 320 L640 440 Z" fill="#cbd5e1"/>
        <text x="400" y="510" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#64748b">이미지를 불러올 수 없습니다</text>
      </svg>`
    );

  function getFallbackImage() {
    return FALLBACK_IMAGE_SVG;
  }

  /** 파일 유효성 검사. 문제가 있으면 오류 메시지를 반환, 정상이면 null */
  function validateImageFile(file) {
    if (!file) {
      return "이미지 파일을 선택해 주세요.";
    }
    if (!file.type || !file.type.startsWith("image/")) {
      return "이미지 파일만 업로드할 수 있습니다.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "이미지 크기는 10MB 이하여야 합니다.";
    }
    return null;
  }

  /**
   * Cloudinary에 이미지 업로드.
   * @param {File} file
   * @param {(percent:number)=>void} onProgress
   * @returns {Promise<{imageUrl:string, imageMeta:object}>}
   */
  function uploadImage(file, onProgress) {
    return new Promise((resolve, reject) => {
      const validationError = validateImageFile(file);
      if (validationError) {
        reject(new Error(validationError));
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", CLOUDINARY.uploadPreset);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`);
      xhr.timeout = UPLOAD_TIMEOUT_MS;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        let res = null;
        try {
          res = JSON.parse(xhr.responseText);
        } catch (e) {
          /* ignore */
        }
        if (xhr.status >= 200 && xhr.status < 300 && res && res.secure_url) {
          resolve({
            imageUrl: res.secure_url,
            imageMeta: {
              source: "cloudinary",
              publicId: res.public_id,
              alt: file.name,
            },
          });
        } else {
          const reason = res && res.error && res.error.message ? res.error.message : `HTTP ${xhr.status}`;
          reject(new Error(`이미지 업로드에 실패했습니다. (${reason})`));
        }
      };
      xhr.onerror = () => reject(new Error("네트워크 오류로 이미지 업로드에 실패했습니다."));
      xhr.ontimeout = () => reject(new Error("이미지 업로드 시간이 초과되었습니다. 다시 시도해 주세요."));
      xhr.onabort = () => reject(new Error("이미지 업로드가 취소되었습니다."));

      xhr.send(formData);
    });
  }

  App.mediaService = {
    getFallbackImage,
    validateImageFile,
    uploadImage,
  };
})(window);
