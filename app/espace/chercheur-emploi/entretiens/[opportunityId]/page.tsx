import { OpportunityInterview } from "@/components/opportunities/opportunity-interview";

export default async function OpportunityInterviewPage({ params }: {
  params: Promise<{ opportunityId: string }>;
}) {
  const { opportunityId } = await params;
  return <OpportunityInterview opportunityId={opportunityId} />;
}
