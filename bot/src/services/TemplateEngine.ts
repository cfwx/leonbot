export class TemplateEngine {
  render(template: string, vars: Record<string, string | number | undefined>): string {
    let result = template;
    for (const [key, value] of Object.entries(vars)) {
      if (value !== undefined) {
        result = result.replaceAll(`{${key}}`, String(value));
      }
    }
    return result;
  }
}
