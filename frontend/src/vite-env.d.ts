interface ImportMetaEnv {
    readonly VITE_API_URL: string;
    readonly VITE_UPLOADS_URL: string; // 👈 added this
    // add other VITE_ vars here if needed
  }
  
  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }