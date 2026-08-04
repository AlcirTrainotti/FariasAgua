/** Formata CPF (11 dígitos) ou CNPJ (14 dígitos) para exibição; qualquer outro
 * tamanho volta como veio (ex.: documento estrangeiro digitado manualmente). */
export function formatDocument(doc: string | null | undefined): string {
  if (!doc) return "—";
  const digits = doc.replace(/\D/g, "");
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  }
  return doc;
}
