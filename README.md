# Gallery Board (갤러리형 온라인 게시판)

썸네일이 중심이 되는 반응형 갤러리 게시판 웹페이지입니다.
현재는 **Local Storage**와 **미리 준비된 샘플 이미지**를 사용해 동작하며, 이후 **Firebase Firestore**, **Firebase Authentication**, **Cloudinary**를 단계별로 연결하기 쉽도록 서비스 계층을 분리해 설계했습니다.

## 주요 기능
1. **썸네일 중심 갤러리 카드 목록**: 4:3 비율의 썸네일, 제목, 내용 미리보기, 작성일 표시
2. **반응형 그리드**: PC 3열 (`>= 1024px`), 태블릿 2열 (`640px ~ 1023px`), 모바일 1열 (`< 640px`)
3. **게시글 상세 보기**: 큰 이미지와 전체 내용, 작성일(수정 여부 포함) 확인
4. **게시글 작성 · 수정 · 삭제**: 샘플 이미지 선택기, 유효성 검사, 삭제 확인 모달 제공
5. **Local Storage 저장**: 새로고침 후에도 작성/수정/삭제한 데이터가 유지됨

## 폴더 구조
```text
gallery-board/
├── index.html                  # 메인 HTML (갤러리 + 상세/작성/삭제 모달)
├── css/
│   └── style.css               # 반응형 갤러리 스타일시트
├── js/
│   ├── config/
│   │   └── sampleImages.js     # 샘플 이미지 목록 및 초기 시드 게시글
│   ├── services/
│   │   ├── postService.js      # 게시글 CRUD (현재: Local Storage → 추후: Firestore)
│   │   ├── mediaService.js     # 이미지 선택/메타데이터 (추후: Cloudinary 업로드)
│   │   └── authService.js      # 사용자/권한 스텁 (추후: Firebase Auth)
│   ├── utils/
│   │   └── dateFormat.js       # 날짜 포맷 (ISO 문자열 및 Firestore Timestamp 대응)
│   └── app.js                  # UI 렌더링 및 이벤트 제어
└── README.md
```

## 단계별 확장 가이드
1. **Firebase Firestore 연동**: `js/services/postService.js`의 `async` 메서드(`getPosts`, `getPostById`, `createPost`, `updatePost`, `deletePost`) 내부만 Firestore SDK 호출로 교체하면 UI(`app.js`) 변경 없이 전환됩니다.
2. **Firebase Authentication 연동**: `js/services/authService.js`에 로그인/로그아웃 및 `getCurrentUser()`, `canModifyPost(post)` 로직을 구현하고, `index.html`의 `#authSlot` 영역에 로그인/프로필 UI를 연결합니다.
3. **Cloudinary 연동**: `js/services/mediaService.js`에 `uploadImage(file)` 메서드를 추가하고, 작성 폼에서 파일 선택 시 업로드된 `secure_url`과 `public_id`를 `imageUrl` / `imageMeta`에 저장하도록 확장합니다.
