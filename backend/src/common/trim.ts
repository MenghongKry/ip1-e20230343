import { Transform } from 'class-transformer';

// Removes spaces at both ends before validation runs, so "   " fails @Length(2, 100)
// and "  Tripod " is saved as "Tripod". Runs because ValidationPipe has transform: true.
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
