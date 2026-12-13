/* MiRaíz · Configuración de la conexión con Supabase
   Pega aquí la "Project URL" y la clave "anon / publishable" de tu proyecto
   (Supabase → Project Settings → API Keys). Esa clave es pública: la seguridad
   la dan las reglas RLS de supabase/esquema.sql. NUNCA pongas la clave service_role.
   Si los dos campos quedan vacíos, la aplicación funciona en modo demostración. */
window.MIRAIZ_CONFIG = {
  supabaseUrl: "https://qyqsvymhwiwoxpylubes.supabase.co",
  supabaseKey: "sb_publishable_3ag7zQmR9M_VaB406qSDVw_Skk9S8t4",
  // Los usuarios ingresan con su celular; internamente se guarda como celular@dominio
  dominioUsuarios: "miraiz.app",
};
