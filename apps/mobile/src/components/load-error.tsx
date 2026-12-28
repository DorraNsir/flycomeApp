import { Button } from './button';
import { Card } from './card';
import { FormError } from './form-error';

/** Shown instead of data that could not be loaded. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card>
      <FormError message={message} />
      <Button title="Réessayer" variant="light" onPress={onRetry} />
    </Card>
  );
}
