/**
 * Utility functions for mapping between snake_case (backend) and camelCase (frontend)
 */

type SnakeToCamel<T> = T extends object
  ? {
      [K in keyof T as K extends `${infer A}_${infer B}`
        ? `${A}${Capitalize<SnakeToCamel<B>>}`
        : K]: SnakeToCamel<T[K]>;
    }
  : T;

export function snakeToCamel<T extends Record<string, any>>(obj: T): SnakeToCamel<T> {
  if (obj === null || typeof obj !== 'object') return obj as any;
  
  if (Array.isArray(obj)) {
    return obj.map(item => snakeToCamel(item)) as any;
  }
  
  const result: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = typeof value === 'object' && value !== null ? snakeToCamel(value) : value;
  }
  return result;
}

export function camelToSnake<T extends Record<string, any>>(obj: T): Record<string, any> {
  if (obj === null || typeof obj !== 'object') return obj as any;
  
  if (Array.isArray(obj)) {
    return obj.map(item => camelToSnake(item));
  }
  
  const result: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    result[snakeKey] = typeof value === 'object' && value !== null ? camelToSnake(value) : value;
  }
  return result;
}
