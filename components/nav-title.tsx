import { useSidebar } from "@/components/ui/sidebar";
import ThemedLogo from "./themed-logo";

export default function NavTitle() {
	const { state } = useSidebar();

	return (
		<div className="flex flex-row justify-center gap-2 items-center">
			<ThemedLogo width={280} height={280} variant={state === "expanded" ? "light" : "icon"} loading="eager" />
		</div>
	);
}
