import { appIcon, iconParams } from "@/lib/appIcon";

export const generateStaticParams = iconParams;

export const GET = async (_req: Request, { params }: { params: Promise<{ name: string }> }) => appIcon((await params).name, false);
