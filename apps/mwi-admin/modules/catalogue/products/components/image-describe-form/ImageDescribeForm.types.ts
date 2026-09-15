export interface ImageDescribeFormProps {
  files: File[];
  onSubmit: (altTexts: string[]) => Promise<void>;
}
