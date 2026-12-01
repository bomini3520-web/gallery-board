/**
 * authService.js
 * 사용자 인증 정보를 추상화하는 서비스 스텁(Stub).
 *
 * [확장 포인트 - Firebase Authentication]
 * 현재는 로그인 기능을 구현하지 않고 기본 게스트 정보를 반환합니다.
 * 추후 Firebase Auth 연결 시 onAuthStateChanged, signInWithPopup, signOut 등을
 * 이 서비스 내부에 구현하면 게시글 작성자(author) 및 수정/삭제 권한 체크를
 * 자연스럽게 연동할 수 있습니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  function getCurrentUser() {
    return {
      uid: null,
      displayName: "게스트",
      isAnonymous: true,
    };
  }

  /**
   * 게시글 수정/삭제 권한 확인 (현재는 로컬 모드이므로 항상 허용)
   * 추후 Firebase Auth 연동 시 post.author?.uid === currentUser?.uid 로 변경
   */
  function canModifyPost(_post) {
    return true;
  }

  App.authService = {
    getCurrentUser,
    canModifyPost,
  };
})(window);
