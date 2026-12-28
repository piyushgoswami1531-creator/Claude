import { appIcon, iconParams } from "@/lib/appIcon";

export const generateStaticParams = iconParams;

export const GET = (_req: Request, { params }: { params: { name: string } }) => appIcon(params.name, false);
