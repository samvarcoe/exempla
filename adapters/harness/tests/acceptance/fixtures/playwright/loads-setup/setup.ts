// The environment, not a global: Playwright passes what a global setup puts there on to every worker (1.63.0).
export default function setup(): void {
    process.env.ADAPTERS_FIXTURE_SETUP = 'established by the setup file';
}
