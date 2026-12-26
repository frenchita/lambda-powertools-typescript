# Powertools para AWS Lambda en TypeScript

Una función Lambda instrumentada con Logger, Metrics y Tracer de Powertools. Se despliega con AWS SAM y se invoca sin API Gateway.

## Requisitos

- Linux, macOS o WSL con Bash y Git.
- Node.js 24 con npm, AWS CLI v2 y una versión reciente de AWS SAM CLI.
- Una sesión de AWS y una región configurada. La identidad de despliegue necesita permisos para CloudFormation, la Lambda, su rol IAM, el grupo de logs y los artefactos de S3. Para verificar el resultado necesitás poder invocar la función y consultar CloudWatch y X-Ray.

## Instalación

1. Cloná el repositorio y entrá a la carpeta:

   ```bash
   git clone https://github.com/frenchita/lambda-powertools-typescript.git
   cd lambda-powertools-typescript
   ```

2. Confirmá cuenta y región:

   ```bash
   aws sts get-caller-identity
   aws configure list
   ```

3. Instalá dependencias y verificá los tipos:

   ```bash
   npm install
   npm run typecheck
   ```

## Configuración

No copies `.env.example` a `.env`: es un inventario de parámetros de la Lambda. AWS SAM usa los valores de `DemoFunction.Properties.Environment.Variables` en `template.yaml`. El proyecto no lee archivos dotenv ni requiere secretos.

| Variable | Valor de ejemplo | Cómo elegirlo |
| --- | --- | --- |
| `POWERTOOLS_SERVICE_NAME` | `powertools-demo` | Nombre estable del servicio que querés identificar en su telemetría. |
| `POWERTOOLS_METRICS_NAMESPACE` | `PowertoolsDemo` | Namespace personalizado donde querés buscar las métricas de esta función en CloudWatch. |

Los pasos de verificación asumen estos valores. Si los editás en el template, volvé a compilar y desplegar.

## Despliegue

```bash
sam build
sam deploy --stack-name powertools-ts-demo --resolve-s3 --capabilities CAPABILITY_IAM
```

SAM empaqueta el handler con esbuild, carga el artefacto en S3 y despliega el stack. El template activa X-Ray y fija siete días de retención para los logs.

## Ejecución y verificación

```bash
sam remote invoke DemoFunction --stack-name powertools-ts-demo
```

Cuerpo esperado de la respuesta:

```text
{"ok":true}
```

- En CloudWatch Logs Insights, seleccioná `/aws/lambda/powertools-ts-demo` y un rango que incluya la invocación. La siguiente consulta devuelve el log de aplicación:

  ```text
  fields @timestamp, level, message, operation, function_request_id
  | filter message = "Demo completed"
  | sort @timestamp desc
  | limit 20
  ```

- En CloudWatch Metrics buscá `DemoRequests` en `PowertoolsDemo`. Elegí `Sum` y un período que contenga la ejecución. Si fue la única en esa serie y período, esperá un valor de uno. Para métricas nuevas, el listado puede demorar hasta 15 minutos. Buscá `_aws` en los logs para confirmar la emisión de EMF antes de que aparezca la serie.
- En CloudWatch, abrí X-Ray traces en la región del despliegue. En una traza muestreada de `powertools-ts-demo`, buscá el subsegmento `demo.work` con la anotación `demo_path` igual a `invoke`. Si no hay trazas, invocá de nuevo y esperá la ingestión.

## Estructura

```text
.
├── .env.example      Variables de la función y valores de ejemplo.
├── .gitignore        Exclusiones para dependencias y artefactos locales.
├── package.json      Dependencias y script de verificación de tipos.
├── src/
│   └── handler.ts    Handler de Lambda con logs, métricas y trazas.
├── template.yaml     Función, grupo de logs y configuración de build de SAM.
└── tsconfig.json     Opciones del chequeo de TypeScript.
```

## Limpieza

```bash
sam delete --stack-name powertools-ts-demo
```

Esto borra el stack, incluida la función, el rol y el grupo de logs. El bucket administrado por SAM puede seguir existiendo y servir a otros despliegues. No lo borres sin verificar quién lo usa.

## Solución de problemas

- `Esbuild Failed: Cannot find esbuild`: instalá las dependencias de desarrollo y corré el build desde la raíz del proyecto.
- `Unable to locate credentials`: configurá o renová tu sesión de AWS. Usá la misma cuenta, perfil y región durante todo el recorrido.
- `InsufficientCapabilitiesException`: pasá `CAPABILITY_IAM` con el comando de despliegue indicado.
- `AccessDenied`: confirmá qué identidad está haciendo la operación y revisá los permisos de esa identidad. El rol de despliegue y el de ejecución de Lambda no son el mismo.

## Licencia

Dominio público ([The Unlicense](https://unlicense.org)). Podés usar, copiar, modificar, distribuir y vender este código, para lo que quieras, sin pedir permiso y sin nombrar al autor. Ver [LICENSE](LICENSE).

---

📖 Tutorial completo: https://danielsegovia.com/tutoriales/powertools-para-aws-lambda-en-typescript/
