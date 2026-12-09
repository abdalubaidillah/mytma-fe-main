import ProtectedLayout from "@/components/layout/protected-layout";
import { ReactNode } from "react";

export default async function Layout({ children, header, sidebar }: { children: ReactNode, header: ReactNode, sidebar: ReactNode; }) {

	return (
		<>
			<ProtectedLayout header={header} sidebar={sidebar}>
				{children}
			</ProtectedLayout>
		</>
	);
}