/* global importScripts, firebase */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCJiWEa6Y_cY7D-dmt2zA8KJSkZ6xrEUHA',
  authDomain: 'infliq-12e15.firebaseapp.com',
  projectId: 'infliq-12e15',
  storageBucket: 'infliq-12e15.firebasestorage.app',
  messagingSenderId: '808188218779',
  appId: '1:808188218779:web:5f89b2a49b78ae1a0d653e',
  measurementId: 'G-RZQNKFXZLG',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || 'INFLIQ';
  const options = {
    body: payload?.notification?.body || 'You have a new notification',
    icon: '/favicon.svg',
  };
  self.registration.showNotification(title, options);
});
