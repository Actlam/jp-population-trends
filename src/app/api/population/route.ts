import { type NextRequest, NextResponse } from "next/server";
import * as v from "valibot";
import { PrefCodeQuerySchema } from "@/domain/schemas";
import { fetchPopulationComposition, PopulationApiError } from "@/server/populationApi";

export async function GET(request: NextRequest) {
  const rawPrefCode = request.nextUrl.searchParams.get("prefCode") ?? undefined;
  const parsedQuery = v.safeParse(PrefCodeQuerySchema, rawPrefCode);

  if (!parsedQuery.success) {
    const firstMessage = parsedQuery.issues[0]?.message ?? "prefCode クエリパラメータが不正です";
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message: firstMessage,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await fetchPopulationComposition(parsedQuery.output);
    return NextResponse.json(
      { result },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    if (error instanceof PopulationApiError) {
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.status },
      );
    }

    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "予期しないエラーが発生しました",
        },
      },
      { status: 500 },
    );
  }
}
