export interface IService {
  name: string;
  description: string;
}

// A null result keeps the whole draft in the editor. An empty list removes all services.
export function readServiceDraft(fields: FormData): IService[] | null {
  const names = fields.getAll("name");
  const descriptions = fields.getAll("description");
  if (names.length !== descriptions.length) return null;
  const services: IService[] = [];
  for (const [index, name] of names.entries()) {
    const description = descriptions[index];
    if (
      typeof name !== "string" ||
      typeof description !== "string" ||
      !name.trim() ||
      !description.trim()
    )
      return null;
    services.push({ name: name.trim(), description: description.trim() });
  }
  return services;
}
