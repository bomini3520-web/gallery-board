/**
 * firebaseConfig.js
 * Firebase 웹 앱 설정 및 Firestore 초기화 (compat SDK, CDN 로드).
 * 참고: 웹 apiKey는 비밀키가 아니며, 실제 보호는 Firestore 보안 규칙(firestore.rules)이 담당합니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  const firebaseConfig = {
    apiKey: "AIzaSyBQKAYZsjehRCHJDzNWZagA0Fwt0C6OouM",
    authDomain: "gallery-board-ed60f.firebaseapp.com",
    projectId: "gallery-board-ed60f",
    storageBucket: "gallery-board-ed60f.firebasestorage.app",
    messagingSenderId: "47794322719",
    appId: "1:47794322719:web:599c46e7c4d0c71784c42a",
  };

  if (!global.firebase) {
    console.error("Firebase SDK 로드에 실패했습니다.");
    return;
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  App.firebase = {
    db: firebase.firestore(),
    // 다음 단계: App.firebase.auth = firebase.auth(); (Authentication 연결)
  };
})(window);
