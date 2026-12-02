/**
 * authService.js
 * Firebase Authentication(이메일/비밀번호) 기반 사용자 인증 및 권한 서비스.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  let currentUser = null;
  let isInitialized = false;
  const listeners = new Set();

  function _getAuth() {
    return App.firebase && App.firebase.auth ? App.firebase.auth : null;
  }

  function _sanitizeDisplayName(name, email) {
    const trimmed = typeof name === "string" ? name.trim() : "";
    if (trimmed) {
      return trimmed.slice(0, 40);
    }
    if (typeof email === "string" && email.includes("@")) {
      const localPart = email.split("@")[0].trim();
      if (localPart) {
        return localPart.slice(0, 40);
      }
    }
    return "사용자";
  }

  function _formatUser(fbUser) {
    if (!fbUser) return null;
    const email = fbUser.email || "";
    return {
      uid: fbUser.uid,
      email,
      displayName: _sanitizeDisplayName(fbUser.displayName, email),
    };
  }

  function _notify() {
    listeners.forEach((callback) => {
      try {
        callback(currentUser);
      } catch (err) {
        console.error("인증 상태 리스너 실행 오류:", err);
      }
    });
  }

  function _mapAuthError(error) {
    const code = (error && error.code) || "";
    const messages = {
      "auth/email-already-in-use": "이미 사용 중인 이메일입니다.",
      "auth/invalid-email": "올바른 이메일 형식이 아닙니다.",
      "auth/weak-password": "비밀번호는 6자 이상이어야 합니다.",
      "auth/user-not-found": "이메일 또는 비밀번호가 올바르지 않습니다.",
      "auth/wrong-password": "이메일 또는 비밀번호가 올바르지 않습니다.",
      "auth/invalid-credential": "이메일 또는 비밀번호가 올바르지 않습니다.",
      "auth/too-many-requests": "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
      "auth/network-request-failed": "네트워크 연결을 확인한 후 다시 시도해 주세요.",
      "auth/operation-not-allowed":
        "Firebase Console에서 이메일/비밀번호 로그인 방식이 활성화되어 있지 않습니다.",
      "auth/user-disabled": "비활성화된 계정입니다. 관리자에게 문의해 주세요.",
    };

    const mapped = new Error(
      messages[code] || (error && error.message) || "인증 처리 중 오류가 발생했습니다."
    );
    mapped.code = code;
    return mapped;
  }

  const authInstance = _getAuth();
  if (authInstance) {
    authInstance.onAuthStateChanged((fbUser) => {
      currentUser = _formatUser(fbUser);
      isInitialized = true;
      _notify();
    });
  }

  /** 현재 로그인한 사용자 정보 반환 (비로그인 시 null) */
  function getCurrentUser() {
    if (currentUser) return currentUser;
    const auth = _getAuth();
    if (auth && auth.currentUser) {
      currentUser = _formatUser(auth.currentUser);
    }
    return currentUser;
  }

  /** 로그인 여부 확인 */
  function isSignedIn() {
    const user = getCurrentUser();
    return Boolean(user && user.uid);
  }

  /** 인증 상태 변경 구독 */
  function onAuthStateChanged(callback) {
    if (typeof callback !== "function") {
      return function () {};
    }
    listeners.add(callback);
    if (isInitialized) {
      callback(currentUser);
    }
    return function unsubscribe() {
      listeners.delete(callback);
    };
  }

  /** 이메일/비밀번호 회원가입 */
  async function signUp({ email, password, displayName }) {
    const auth = _getAuth();
    if (!auth) {
      throw new Error("Firebase Authentication이 초기화되지 않았습니다.");
    }

    const cleanEmail = typeof email === "string" ? email.trim() : "";
    if (!cleanEmail) {
      throw new Error("이메일을 입력해 주세요.");
    }
    if (typeof password !== "string" || password.length < 6) {
      throw new Error("비밀번호는 6자 이상 입력해 주세요.");
    }

    try {
      const cred = await auth.createUserWithEmailAndPassword(cleanEmail, password);
      const cleanName = _sanitizeDisplayName(displayName, cleanEmail);
      await cred.user.updateProfile({ displayName: cleanName });

      // onAuthStateChanged가 updateProfile 이전에 먼저 실행될 수 있으므로 최신 프로필로 동기화
      currentUser = {
        uid: cred.user.uid,
        email: cred.user.email || cleanEmail,
        displayName: cleanName,
      };
      isInitialized = true;
      _notify();
      return currentUser;
    } catch (error) {
      throw _mapAuthError(error);
    }
  }

  /** 이메일/비밀번호 로그인 */
  async function signIn({ email, password }) {
    const auth = _getAuth();
    if (!auth) {
      throw new Error("Firebase Authentication이 초기화되지 않았습니다.");
    }

    const cleanEmail = typeof email === "string" ? email.trim() : "";
    if (!cleanEmail) {
      throw new Error("이메일을 입력해 주세요.");
    }
    if (!password) {
      throw new Error("비밀번호를 입력해 주세요.");
    }

    try {
      const cred = await auth.signInWithEmailAndPassword(cleanEmail, password);
      currentUser = _formatUser(cred.user);
      isInitialized = true;
      _notify();
      return currentUser;
    } catch (error) {
      throw _mapAuthError(error);
    }
  }

  /** 로그아웃 */
  async function signOut() {
    const auth = _getAuth();
    if (!auth) return;
    await auth.signOut();
    currentUser = null;
    _notify();
  }

  /** 게시글 수정/삭제 권한 확인 (작성자 UID와 현재 로그인 사용자 UID 비교) */
  function canModifyPost(post) {
    const user = getCurrentUser();
    if (!user || !user.uid || !post) return false;
    const ownerUid = (post.author && post.author.uid) || post.authorUid || null;
    return Boolean(ownerUid && ownerUid === user.uid);
  }

  App.authService = {
    getCurrentUser,
    isSignedIn,
    onAuthStateChanged,
    signUp,
    signIn,
    signOut,
    canModifyPost,
  };
})(window);
