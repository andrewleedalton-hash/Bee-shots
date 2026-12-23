// 1) Paste your Firebase web-app settings here (see SETUP.md, step 3).
export const FIREBASE = {
  apiKey: "AIzaSyAvnJ7er4pdBl0X0f3T9w8vFFh-7b8wjng",
  authDomain: "beeshots.firebaseapp.com",
  storageBucket: "beeshots.firebasestorage.app",
  projectId: "beeshots",
  appId: "1:184231914911:web:74a599871debc717e421aa"
};
// 2) Google accounts that can post updates and manage bookings (must match firestore.rules).
export const ADMINS = ["andrewleedalton@gmail.com"];
// 3) Optional: welcome emails through EmailJS (see SETUP.md, step 6). Leave empty to skip.
// template = welcome email; approveTemplate = booking approved/rejected email (see SETUP.md).
export const EMAILJS = { service: "", template: "", approveTemplate: "", key: "" };
