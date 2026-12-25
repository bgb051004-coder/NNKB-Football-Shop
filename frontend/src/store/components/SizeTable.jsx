import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const SIZE_GUIDE = [['S', '160–165', '84–90', '48', '68'], ['M', '165–170', '90–96', '50', '70'], ['L', '170–175', '96–102', '52', '72'], ['XL', '175–180', '102–108', '54', '74']];

/** Bảng số đo theo cỡ (cm) kèm cách đo. */
export default function SizeTable() {
  return (
    <>
      <Table label="Bảng kích cỡ">
        <TableHeader><TableRow><TableHead>Cỡ</TableHead><TableHead numeric>Chiều cao</TableHead><TableHead numeric>Vòng ngực</TableHead><TableHead numeric>Ngang áo</TableHead><TableHead numeric>Dài áo</TableHead></TableRow></TableHeader>
        <TableBody>{SIZE_GUIDE.map(([size, ...cells]) => <TableRow key={size}><TableCell className="font-semibold">{size}</TableCell>{cells.map((cell, index) => <TableCell key={index} numeric>{cell}</TableCell>)}</TableRow>)}</TableBody>
      </Table>
      <p className="py-4 text-sm text-muted-foreground">Vòng ngực là số đo cơ thể. Ngang áo đo khi trải phẳng, từ nách bên này sang nách bên kia. Nằm giữa hai cỡ thì chọn cỡ lớn hơn.</p>
    </>
  );
}
