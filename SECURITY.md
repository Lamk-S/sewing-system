# Política de seguridad

LamkSew maneja datos de producción y de asistencia de trabajadores. Esta política explica qué versiones reciben correcciones de seguridad y cómo reportar una vulnerabilidad.

## Versiones con soporte

El proyecto está en etapa Pre-1.0. Solo se corrige la rama `main` y lo que se despliega a partir de ella. No se mantienen versiones anteriores.

## Cómo reportar una vulnerabilidad

**No abras un issue público para reportar una vulnerabilidad.**

Usa el [reporte privado de vulnerabilidades de GitHub](https://github.com/Lamk-S/sewing-system/security/advisories/new) (pestaña **Security** > **Advisories** > **Report a vulnerability**).

Si esa opción no está disponible, abre un issue sin detalles técnicos que solo pida un canal privado de contacto, y no publiques pasos de reproducción, datos ni capturas con información sensible.

Incluye en el reporte:

1. El tipo de problema (por ejemplo, acceso a datos de otro usuario o escalada de privilegios).
2. Los pasos para reproducirlo.
3. El impacto que crees que tiene sobre el sistema o los usuarios.
4. Si lo probaste, en qué entorno (usa un proyecto de prueba, no datos reales de un taller).

El mantenedor confirmará la recepción y te informará del estado de la corrección. No se fija un plazo de respuesta.

## Alcance y modelo de amenazas

Antes de reportar, ten en cuenta lo siguiente:

* **Clave anónima de Supabase.** `VITE_SUPABASE_ANON_KEY` está pensada para ser pública y viaja en el código del navegador. Que sea visible no es una vulnerabilidad. El acceso a los datos depende de las políticas *Row Level Security* de PostgreSQL. Un reporte útil muestra cómo esas políticas permiten leer o escribir lo que no deberían. La clave `service_role` no debe estar nunca en el cliente; si encuentras una, repórtala.
* **Datos en el dispositivo.** La aplicación funciona sin conexión y guarda en el equipo, sin cifrar, los bultos y turnos aún no enviados (IndexedDB), además de la sesión y una copia del perfil (almacenamiento local del navegador). La seguridad física del equipo y su bloqueo son responsabilidad del taller. Cerrar sesión no borra los tickets pendientes, para no perder producción registrada.
* **Equipos compartidos.** Ver las recomendaciones en [Seguridad](./docs/security.md).

Los detalles técnicos de las protecciones y de las limitaciones conocidas están en [docs/security.md](./docs/security.md).