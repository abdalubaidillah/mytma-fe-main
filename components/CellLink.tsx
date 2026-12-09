import { formatNumber } from "@/lib/format";
import Link from "next/link";

function CellLink({
   value,
   href,
}: {
   value: number;
   href: string;
}) {
   if (value <= 0) {
      return <span className="text-gray-400">{formatNumber(value)}</span>;
   }

   return (
      <Link href={href} className="hover:underline">
         {formatNumber(value)}
      </Link>
   );
}
