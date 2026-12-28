import { HEALTH_PATH } from '@flycome/shared';

export default function HomePage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  return (
    <main>
      <h1>Flycome</h1>
      <p>The web application is running.</p>
      <p>
        API health: <a href={`${apiUrl}${HEALTH_PATH}`}>{`${apiUrl}${HEALTH_PATH}`}</a>
      </p>
    </main>
  );
}
