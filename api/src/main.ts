import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Permitimos CORS para que el frontend pueda consumir la API sin problemas
  app.enableCors();
  const port = process.env.PORT || 3001;
  await app.listen(port as number);
  console.log(`API escuchando en el puerto ${port}`);
}

bootstrap().catch((err) => {
  console.error('Error al iniciar la aplicación:', err);
});