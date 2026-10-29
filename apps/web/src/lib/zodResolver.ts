import { z } from 'zod';

export function zodResolver<T extends z.ZodType<any, any>>(schema: T) {
  return async (values: any) => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data, errors: {} };
    }

    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const fieldPath = issue.path.join('.');
      if (!errors[fieldPath]) {
        errors[fieldPath] = {
          type: issue.code,
          message: issue.message,
        };
      }
    }

    return {
      values: {},
      errors,
    };
  };
}
