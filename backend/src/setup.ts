import { INestApplication, ValidationPipe } from '@nestjs/common';

// Shared by main.ts and the e2e tests, so the tests run the app exactly as it runs for real.
export function configureApp(app: INestApplication) {
  // Validate every request body and query string against its DTO class.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // only keep properties that have a decorator in the DTO...
      forbidNonWhitelisted: true, // ...and answer 400 when the client sends any other property
      transform: true, // turn the plain JSON into an instance of the DTO class
    }),
  );
  // Let the Vue dev server (another origin) call this API from the browser.
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' });
}
