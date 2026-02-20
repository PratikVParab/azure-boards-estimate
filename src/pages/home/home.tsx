import { Card } from "azure-devops-ui/Card";
import { ObservableValue } from "azure-devops-ui/Core/Observable";
import { FilterBar } from "azure-devops-ui/FilterBar";
import { Header } from "azure-devops-ui/Header";
import { MessageCard, MessageCardSeverity } from "azure-devops-ui/MessageCard";
import { Page } from "azure-devops-ui/Page";
import { Tab, TabBar } from "azure-devops-ui/Tabs";
import { KeywordFilterBarItem } from "azure-devops-ui/TextFilterBarItem";
import { Filter } from "azure-devops-ui/Utilities/Filter";
import * as React from "react";
import { connect } from "react-redux";
import CreatePanel from "../../components/create/panel";
import { SessionList } from "../../components/sessionList";
import { ISessionDisplay } from "../../model/session";
import { IState } from "../../reducer";
import { IPageProps } from "../props";
import SettingsPanel from "../settings/settings";
import "./home.scss";
import {
    clearError,
    deleteSession,
    filter,
    loadSessions
} from "./sessionsActions";
import { getDisplaySessions, getLegacySessions } from "./sessionsSelectors";

interface IHomePageParams {
    ids?: string;
}

interface IHomePageProps extends IPageProps<IHomePageParams> {
    sessions: ISessionDisplay[];
    legacySessions: ISessionDisplay[];
    error: string | null;

}

const Actions = {
    onInit: loadSessions,
    filter,
    clearError,
    deleteSession,
};

class HomePage extends React.Component<IHomePageProps & typeof Actions> {
    filter: Filter;
    filterToggled = new ObservableValue<boolean>(false);

    constructor(props: IHomePageProps & typeof Actions) {
        super(props);

        this.filter = new Filter();
        this.filter.subscribe(state => {
            props.filter(state["keyword"] && state["keyword"]!.value);
        });
    }

    componentDidMount() {
        this.props.onInit();
    }

    render(): JSX.Element {
        const {
            clearError,
            error,
            history,
            match,
            sessions,
            legacySessions,
            deleteSession
        } = this.props;

        const activeSessions = sessions ? sessions.length : 0;
        const legacySessionCount = legacySessions ? legacySessions.length : 0;
        const totalSessions = activeSessions + legacySessionCount;

        const heroStats = [
            { label: "Active sessions", value: activeSessions },
            { label: "Legacy archives", value: legacySessionCount },
            { label: "Total created", value: totalSessions }
        ];

        return (
            <Page className="home-shell flex-grow">
                <div className="home-hero">
                    <div className="home-hero__primary">
                        <span className="home-hero__eyebrow">Planning Poker</span>
                        <h2 className="home-hero__headline">
                            Plan sprints with confident, premium estimation sessions
                        </h2>
                        <p className="home-hero__description">
                            Host an elegant estimation experience that keeps delivery teams focused,
                            transparent, and in sync without leaving Azure Boards.
                        </p>
                        <div className="home-hero__actions">
                            <button
                                type="button"
                                className="home-hero__cta home-hero__cta--primary"
                                onClick={this.create}
                            >
                                Create session
                            </button>
                            <button
                                type="button"
                                className="home-hero__cta home-hero__cta--secondary"
                                onClick={this.openSettings}
                            >
                                Adjust defaults
                            </button>
                        </div>
                    </div>

                    <div className="home-hero__stats">
                        {heroStats.map(stat => (
                            <div className="home-hero__stat-card" key={stat.label}>
                                <span className="home-hero__stat-value">
                                    {stat.value.toLocaleString()}
                                </span>
                                <span className="home-hero__stat-label">{stat.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <TabBar
                    selectedTabId={"sessions"}
                    onSelectedTabChanged={this.onSelectedTabChanged}
                    renderAdditionalContent={this.renderTabBarCommands}
                    disableSticky={true}
                >
                    <Tab id="sessions" name="Sessions" />
                </TabBar>  

                <div className="page-content page-content-top">
                    {error && (
                        <MessageCard
                            className="fatal-error"
                            severity={MessageCardSeverity.Error}
                            onDismiss={clearError}
                        >
                            {error}
                        </MessageCard>
                    )}

                    {sessions && sessions.length > 0 && (
                        <Card className="home-shell__panel flex-grow">
                            <SessionList
                                history={history}
                                sessions={sessions}
                                onEndSession={deleteSession}
                          
                                
                            />
                        </Card>
                    )}

                    {false && legacySessions && legacySessions.length > 0 && (
                        <Card
                            titleProps={{ text: "Migrated Sessions" }}
                            className="home-shell__panel flex-grow legacy-sessions"
                        >
                            <SessionList
                                history={history}
                                sessions={legacySessions}
                                onEndSession={deleteSession}
                                hideContextMenu={true}
                            />
                        </Card>
                    )}
                </div>

                {match.path.indexOf("/create") !== -1 && (
                    <CreatePanel
                        onDismiss={this.closeCreate}
                        workItemIds={
                            (this.props.match.params.ids &&
                                this.props.match.params.ids
                                    .split(",")
                                    .map<number>(x => parseInt(x, 10))) ||
                            undefined
                        }
                    />
                )}

                {match.path.indexOf("/settings") !== -1 && (
                    <SettingsPanel onDismiss={this.closeSettings} />
                )}
            </Page>
        );
    }

    private onFilterBarDismissClicked = () => {
        this.filter.reset();
        this.filterToggled.value = false;
    };

    private onSelectedTabChanged = () => {};

    private renderTabBarCommands = () => {
        return (
            <>
                <FilterBar
                    className="home-filter depth-8"
                    filter={this.filter}
                    onDismissClicked={this.onFilterBarDismissClicked}
                >
                    <KeywordFilterBarItem filterItemKey="keyword" />
                </FilterBar>
            </>
        );
    };

    private create = () => {
        const { history } = this.props;
        history.push("/create");
    };

    private openSettings = () => {
        const { history } = this.props;
        history.push("/settings");
    };

    private closeCreate = () => {
        const { history } = this.props;
        history.push("/");
    };

    private closeSettings = () => {
        const { history } = this.props;
        history.push("/");
    };
}

export default connect(
    (state: IState) => ({
        sessions: getDisplaySessions(
            state.sessions,
            (state.sessions.filteredSessions &&
                state.sessions.filteredSessions) ||
                state.sessions.sessions
        ),
        legacySessions: getLegacySessions(state.sessions),
        error: state.sessions.error
    }),
    Actions
)(HomePage);
