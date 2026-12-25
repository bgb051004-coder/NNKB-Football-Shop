import { DownloadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const FORMATS = [['xlsx', 'Excel (.xlsx)'], ['json', 'JSON (.json)'], ['xml', 'XML (.xml)']];

export default function ExportMenu({ onExport, disabled, busy = false, ...props }) {
  return (
    <DropdownMenu {...props}>
      <DropdownMenuTrigger asChild><Button variant="outline" disabled={disabled || busy}><DownloadIcon aria-hidden="true" />{busy ? 'Đang xuất…' : 'Xuất file'}</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{FORMATS.map(([format, label]) => <DropdownMenuItem key={format} onSelect={() => onExport(format)}>{label}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}
