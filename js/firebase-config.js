// Firebase web uygulaması yapılandırması.
// Firebase konsolu → Proje ayarları → Genel → Uygulamalarınız → Web uygulaması → "Yapılandırma".
// Bu değerler gizli değildir; erişimi firestore.rules korur.
// Boş (null) kalırsa oyun hesapsız çalışır: kayıt yalnızca bu tarayıcıda tutulur, Analytics yüklenmez.

export const firebaseConfig = {
  apiKey: "AIzaSyB-PUQfkxPM6glVZgMPQaEPElqaDdz35f4",
  authDomain: "talihli.firebaseapp.com",
  projectId: "talihli",
  storageBucket: "talihli.firebasestorage.app",
  messagingSenderId: "907600807343",
  appId: "1:907600807343:web:38af8baa4361735006db5a",
  measurementId: "G-Y16QKMMQXT",
};

// Örnek:
// export const firebaseConfig = {
//   apiKey: "…",
//   authDomain: "talihli.firebaseapp.com",
//   projectId: "talihli",
//   storageBucket: "talihli.firebasestorage.app",
//   messagingSenderId: "…",
//   appId: "…",
//   measurementId: "G-…",
// };
