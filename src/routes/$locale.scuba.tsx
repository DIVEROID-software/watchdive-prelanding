import { createFileRoute } from "@tanstack/react-router";
import { KoFitPilot } from "@/components/segments/KoFitPilot";
import { SegmentLanding } from "@/components/segments/SegmentLanding";
import { localeFromPathSegment } from "@/lib/i18n/locale";
import { LocalizedBetaReviewBodiesProvider } from "@/lib/i18n/use-current-locale";
import { loadSegmentLanding, segmentHead } from "@/lib/segments/route";

export const Route = createFileRoute("/$locale/scuba")({
  loader: ({ params }) => loadSegmentLanding(localeFromPathSegment(params.locale) ?? "en"),
  head: ({ params, match }) =>
    segmentHead(localeFromPathSegment(params.locale) ?? "en", "scuba", match.context.messages),
  component: LocaleScubaSegmentPage,
});

function LocaleScubaSegmentPage() {
  const { locale } = Route.useParams();
  const { reviewBodies } = Route.useLoaderData();
  return (
    <LocalizedBetaReviewBodiesProvider reviewBodies={reviewBodies}>
      <SegmentLanding segment="scuba" />
      {locale === "ko" && <KoFitPilot />}
    </LocalizedBetaReviewBodiesProvider>
  );
}
