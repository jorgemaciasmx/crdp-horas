// Configuración de CRDP Horas.
// Producción: conectado al proyecto crdp-horas de Supabase (organización CRDP).
// La clave anon es pública por diseño; la seguridad la dan las reglas de la base de datos.
// Para volver al modo demo, deja SUPABASE_URL vacío.
window.CRDP_CONFIG = {
  SUPABASE_URL: "https://ljujzhzqdbqdbkgdxnvv.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqdWp6aHpxZGJxZGJrZ2R4bnZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MDM3MjUsImV4cCI6MjExMTQ3OTcyNX0.PrIkHYVJKfn3tJpYlTLOLadRfFEy9LXUGVyvtqE9K9I",

  // Contraseña inicial del módulo de socios en modo demo (hash SHA-256 de "crdp2026").
  // Se puede cambiar desde Socios > Configuración. En producción el acceso de socios
  // se controla con su cuenta de Supabase y el rol "Socio".
  SOCIOS_PASSWORD_SHA256: "2fcdd2f4770521ca2ccd5510620196fcf736ab20e285aaf20b7fddfbb1a6d235",

  // Valores iniciales, editables por los socios.
  JORNADA_HORAS: 8,
  HORA_ALERTA: "18:00",
  TARIFAS_COSTO: { "Socio": 2200, "Gerente": 1100, "Senior": 650, "Staff": 380, "Especialista administrativo": 320 },
  CARGOS: ["Socio", "Gerente", "Senior", "Staff", "Especialista administrativo"],
  RAZON_SOCIAL: "CRDP Consultoría Fiscal, S.C."
};
