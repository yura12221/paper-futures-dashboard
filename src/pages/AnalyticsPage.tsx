import { Panel } from "../components/common/Panel";
import { DistributionBars } from "../components/charts/StatCharts";
import type { AnalyticsResponse } from "../types/telemetry";

export function AnalyticsPage({ analytics }: { analytics: AnalyticsResponse }) {
  return (
    <div className="pageGrid">
      <section className="gridTwo">
        <Panel title="PnL by symbol">
          <DistributionBars data={analytics.pnlBySymbol} currency />
        </Panel>
        <Panel title="PnL by setup type">
          <DistributionBars data={analytics.pnlBySetupType} currency />
        </Panel>
        <Panel title="PnL by exit reason">
          <DistributionBars data={analytics.pnlByExitReason} currency />
        </Panel>
        <Panel title="PnL by H1 regime">
          <DistributionBars data={analytics.pnlByH1Regime} currency />
        </Panel>
        <Panel title="Win rate by score bucket">
          <DistributionBars data={analytics.winRateByScoreBucket} />
        </Panel>
        <Panel title="Expectancy by score bucket">
          <DistributionBars data={analytics.expectancyByScoreBucket} currency />
        </Panel>
        <Panel title="Win rate by hour">
          <DistributionBars data={analytics.winRateByHour} />
        </Panel>
        <Panel title="PnL by weekday">
          <DistributionBars data={analytics.pnlByWeekday} currency />
        </Panel>
      </section>
    </div>
  );
}
