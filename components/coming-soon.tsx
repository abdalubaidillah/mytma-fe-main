import { Card, CardContent } from "@/components/ui/card";

export default function ComingSoon({ title, description }: { title: string, description: string }) {
    return (
        <div className="flex flex-col gap-6 w-full h-full p-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold uppercase tracking-tight">{title}</h1>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            
            <Card className="flex-1 min-h-[400px] flex items-center justify-center bg-card/50 border-none shadow-none rounded-xl">
                <CardContent className="p-0">
                    <p className="text-muted-foreground">Fitur ini segera hadir.</p>
                </CardContent>
            </Card>
        </div>
    );
}
