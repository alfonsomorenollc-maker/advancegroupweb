import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

// La web pública LEE el CMS del ERP y ESCRIBE las aplicaciones de empleo a la
// misma base (orgs/org1/job_applicants) y su CV al mismo Storage
// (applicants/{id}/...). Así el equipo las ve en Reclutamiento del ERP sin que
// el aplicante salga de advancegrouppr.com.
const firebaseConfig = {
  projectId: "studio-6178025131-e7aab",
  appId: "1:596149376258:web:ad238b93583e5db4e65e1b",
  // OJO (23-oct-2026): esta clave estaba mal escrita por UN carácter ("Btgg"
  // en vez de "Btqg"). Google respondía "API key not valid": Firestore toleraba
  // las lecturas, pero App Check no podía canjear el token. Es la misma clave
  // web pública del ERP (src/firebase/config.ts de AdvanceOS).
  apiKey: "AIzaSyC1vft25sF8f2MLo9TvqBtqgFaym-rcEbQ",
  authDomain: "studio-6178025131-e7aab.firebaseapp.com",
  storageBucket: "studio-6178025131-e7aab.firebasestorage.app",
  messagingSenderId: "596149376258"
};

const app = initializeApp(firebaseConfig);

// App Check (23-oct-2026): la web usa la MISMA app de Firebase y el MISMO
// Storage que el ERP, y el ERP ya exige App Check (se está activando el
// bloqueo en Storage). Sin esto, subir el CV desde advancegrouppr.com dejaría
// de funcionar. reCAPTCHA Enterprise por puntaje: invisible para el aplicante.
// La site key es pública por naturaleza (va al navegador) y está restringida
// a los dominios de la web y del ERP. En emuladores se usa el debug token
// oficial del SDK (reCAPTCHA no puede verificar localhost).
const APPCHECK_SITE_KEY = import.meta.env.VITE_APPCHECK_SITE_KEY || '6LfkLfctAAAAAE8vyRWfkjAipc1YQTvykrHdhtT_';
if (typeof window !== 'undefined') {
  try {
    const local = import.meta.env.VITE_FIREBASE_EMULATOR === '1'
      || ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (local) self.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(APPCHECK_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (e) {
    // Nunca tumbar la web por esto: sin token, Firestore (lectura del CMS)
    // sigue en monitoreo; solo la subida del CV fallaría, y se vería en consola.
    console.warn('[app-check] no se pudo inicializar:', e && e.message);
  }
}

export const db = getFirestore(app);
export const storage = getStorage(app);

// Emuladores locales (QA E2E sin tocar producción). Solo si Vite corre con
// VITE_FIREBASE_EMULATOR=1; en el build de producción este bloque no aplica.
if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') {
  const host = import.meta.env.VITE_FIREBASE_EMULATOR_HOST || '127.0.0.1';
  connectFirestoreEmulator(db, host, 8080);
  connectStorageEmulator(storage, host, 9199);
}
