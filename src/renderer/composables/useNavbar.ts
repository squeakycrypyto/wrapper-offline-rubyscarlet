export interface NavbarRouteEntry {
	title: string;
	path?: string;
}

export interface NavbarRouteState {
	entries: NavbarRouteEntry[];
}

let routeState:NavbarRouteState = {
	entries: []
};

/**
 * Shared breadcrumb state for the legacy navigation bar.
 * The current renderer only needs route-state registration from the
 * character library; keeping this small avoids importing Electron APIs.
 */
export function useNavbar() {
	return {
		setRouteState(state:NavbarRouteState) {
			routeState = state;
		},
		getRouteState() {
			return routeState;
		}
	};
}
