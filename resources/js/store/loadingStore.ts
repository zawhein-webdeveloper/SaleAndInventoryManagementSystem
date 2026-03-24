type Listener = (state: LoadingState) => void;

interface LoadingState {
    isLoading: boolean;
    pendingRequests: number;
    message?: string;
}

class LoadingStore {
    private state: LoadingState = {
        isLoading: false,
        pendingRequests: 0,
    };

    private listeners = new Set<Listener>();

    private notify() {
        this.listeners.forEach((listener) => listener(this.state));
    }

    private setState(partial: Partial<LoadingState>) {
        this.state = { ...this.state, ...partial };
        this.notify();
    }

    start(message?: string) {
        const nextCount = this.state.pendingRequests + 1;
        this.setState({
            pendingRequests: nextCount,
            isLoading: true,
            message: message ?? this.state.message ?? 'Loading data...',
        });
    }

    end() {
        const nextCount = Math.max(0, this.state.pendingRequests - 1);
        this.setState({
            pendingRequests: nextCount,
            isLoading: nextCount > 0,
            message: nextCount > 0 ? this.state.message : undefined,
        });
    }

    subscribe(listener: Listener) {
        this.listeners.add(listener);
        listener(this.state);
        return () => {
            this.listeners.delete(listener);
        };
    }

    getState() {
        return this.state;
    }
}

const loadingStore = new LoadingStore();

export default loadingStore;

