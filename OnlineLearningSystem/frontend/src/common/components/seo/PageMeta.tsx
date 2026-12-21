import { useDocumentTitle } from '../../hooks';

interface PageMetaProps {
  title?: string;
  description?: string;
}

export function PageMeta({ title, description }: PageMetaProps) {
  useDocumentTitle(title, description);
  return null;
}
