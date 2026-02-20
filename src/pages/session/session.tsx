import {
    CustomHeader,
    HeaderTitle,
    HeaderTitleArea
} from "azure-devops-ui/Header";
import {
    HeaderCommandBar,
    IHeaderCommandBarItem
} from "azure-devops-ui/HeaderCommandBar";
import { Page } from "azure-devops-ui/Page";
import { Tooltip } from "azure-devops-ui/TooltipEx";
import { VssPersona } from "azure-devops-ui/VssPersona";
import { Spinner, SpinnerSize } from "office-ui-fabric-react";
import * as React from "react";
import { connect } from "react-redux";
import { Icon } from "azure-devops-ui/Icon";
import { ICardSet } from "../../model/cards";
import { ISessionEstimates } from "../../model/estimate";
import { IIdentity } from "../../model/identity";
import { ISession, SessionMode } from "../../model/session";
import { IUserInfo } from "../../model/user";
import { IWorkItem } from "../../model/workitem";
import { IState } from "../../reducer";
import { IPageProps } from "../props";
import WorkItemView from "./components/workItemView";
import { getActiveUsers, canPerformAdminActions } from "./selector";
import "./session.scss";
import {
    endSession,
    leaveSession,
    loadedSession,
    loadSession,
    selectWorkItem
} from "./sessionActions";

interface ISessionParams {
    id: string;
}

interface ISessionProps extends IPageProps<ISessionParams> {
    identity: IIdentity;
    status: {
        loading: boolean;
        message: string;
    };
    session: ISession;
    workItems: IWorkItem[];
    estimates: ISessionEstimates;
    cardSet: ICardSet;
    selectedWorkItem: IWorkItem | null;
    activeUsers: IUserInfo[];

    canPerformAdminActions: boolean;
    mode: any;
}

const Actions = {
    loadSession,
    loadedSession,
    selectWorkItem,
    leaveSession,
    endSession
};

interface ISessionComponentState {
    flipped: boolean;
    pendingCollapsed: boolean;
    completedCollapsed: boolean;
}

class Session extends React.Component<
    ISessionProps & typeof Actions,
    ISessionComponentState
> {
    constructor(props: any) {
        super(props);

        this.state = {
            flipped: false,
            pendingCollapsed: false,
            completedCollapsed: false
        };
    }

    componentDidMount() {
        this.props.loadSession(this.props.match.params.id);
    }

    private hasEstimate(workItem: IWorkItem): boolean {
        const { estimate } = workItem;

        if (estimate === null || estimate === undefined) {
            return false;
        }

        return typeof estimate === "string" ? estimate.trim().length > 0 : true;
    }

    private togglePendingGroup = () => {
        this.setState(prevState => ({
            pendingCollapsed: !prevState.pendingCollapsed
        }));
    };

    private toggleCompletedGroup = () => {
        this.setState(prevState => ({
            completedCollapsed: !prevState.completedCollapsed
        }));
    };

    private getSidebarPills(workItem: IWorkItem): string[] {
        const pills: string[] = [];

        if (workItem.workItemType) {
            pills.push(workItem.workItemType);
        }

        if (typeof workItem.AreaPath === "string" && workItem.AreaPath.length) {
            const segments = workItem.AreaPath.split("\\");
            pills.push(segments[segments.length - 1]);
        }

        if (typeof workItem.IterationPath === "string" && workItem.IterationPath.length) {
            const segments = workItem.IterationPath.split("\\");
            pills.push(segments[segments.length - 1]);
        }

        if (workItem.Tags) {
            if (Array.isArray(workItem.Tags)) {
                pills.push(
                    ...workItem.Tags
                        .map(tag => (typeof tag === "string" ? tag.trim() : ""))
                        .filter(Boolean)
                );
            } else if (typeof workItem.Tags === "string") {
                pills.push(
                    ...workItem.Tags
                        .split(";")
                        .map(tag => tag.trim())
                        .filter(Boolean)
                );
            }
        }

        return pills.slice(0, 4);
    }

    private canSelectWorkItems(): boolean {
        const { session, canPerformAdminActions } = this.props;

        return (
            (session.mode === SessionMode.Online && canPerformAdminActions) ||
            session.mode === SessionMode.Offline
        );
    }

    private trySelectWorkItem(workItemId: number): void {
        if (this.canSelectWorkItems()) {
            this.props.selectWorkItem(workItemId);
        }
    }

    private getNumericEstimateValue(workItem: IWorkItem): number | null {
        const { estimate } = workItem;

        if (estimate === undefined || estimate === null) {
            return null;
        }

        if (typeof estimate === "number" && !isNaN(estimate)) {
            return estimate;
        }

        if (typeof estimate === "string" && estimate.trim().length > 0) {
            const parsed = parseFloat(estimate);
            return isNaN(parsed) ? null : parsed;
        }

        return null;
    }

    private getEstimateLabel(workItem: IWorkItem): string | null {
        const { estimate } = workItem;

        if (estimate === undefined || estimate === null) {
            return null;
        }

        if (typeof estimate === "string") {
            return estimate.trim() || null;
        }

        return estimate.toString();
    }

    private formatEstimateValue(value: number): string {
        return Number.isInteger(value) ? value.toString() : value.toFixed(1);
    }

    private renderWorkItemGroup(
        title: string,
        items: IWorkItem[],
        collapsed: boolean,
        toggle: () => void,
        emptyMessage: string,
        renderItem: (workItem: IWorkItem) => React.ReactNode
    ): JSX.Element {
        return (
            <section className="session-sidebar-section">
                <button
                    type="button"
                    className="session-sidebar-section__header"
                    onClick={toggle}
                    aria-expanded={!collapsed}
                >
                    <span className="session-sidebar-section__title">{title}</span>
                    <span className="session-sidebar-section__meta">
                        <span className="session-sidebar-section__count">{items.length}</span>
                        <Icon
                            className="session-sidebar-section__chevron"
                            iconName={collapsed ? "ChevronDown" : "ChevronUp"}
                        />
                    </span>
                </button>
                {!collapsed && (
                    <div className="session-sidebar-section__body">
                        {items.length ? (
                            <ul className="session-sidebar-list">
                                {items.map(renderItem)}
                            </ul>
                        ) : (
                            <div className="session-sidebar-section__empty">
                                {emptyMessage}
                            </div>
                        )}
                    </div>
                )}
            </section>
        );
    }

    render(): JSX.Element {
        const {
            canPerformAdminActions,
            cardSet,
            session,
            status,
            workItems,
            selectedWorkItem,
            leaveSession,
            activeUsers ,
            } = this.props;

      if (status.loading || !session) {
            return (
                <div className="absolute-fill flex-column flex-grow flex-center justify-center">
                    <Spinner size={SpinnerSize.large} />
                    <div>{status.message}</div>
                </div>
            );
        }

            const pendingWorkItems = workItems.filter(workItem => !this.hasEstimate(workItem));
            const completedWorkItems = workItems.filter(workItem => this.hasEstimate(workItem));

            const completedEstimateValues = completedWorkItems
                .map(workItem => this.getNumericEstimateValue(workItem))
                .filter((value): value is number => value !== null);
            const completedEstimateTotal = completedEstimateValues.reduce((sum, value) => sum + value, 0);
            const hasCompletedTotal = completedEstimateValues.length > 0;
            const formattedCompletedTotal = hasCompletedTotal
                ? this.formatEstimateValue(completedEstimateTotal)
                : null;

            const renderSidebarItem = (workItem: IWorkItem, showEstimate?: boolean) => {
                const pills = this.getSidebarPills(workItem);
                const isSelected =
                    !!selectedWorkItem && selectedWorkItem.id === workItem.id;
                const estimateLabel = showEstimate ? this.getEstimateLabel(workItem) : null;

                return (
                    <li key={workItem.id} className="session-sidebar-item">
                        <button
                            type="button"
                            className={isSelected ? "session-sidebar-item__button is-selected" : "session-sidebar-item__button"}
                            onClick={() => this.trySelectWorkItem(workItem.id)}
                        >
                            <div className="session-sidebar-item__row">
                                <span className="session-sidebar-item__title">
                                    #{workItem.id}: {workItem.title}
                                </span>
                                {showEstimate && (
                                    <span className="session-sidebar-item__estimate">
                                        {estimateLabel || "—"}
                                    </span>
                                )}
                            </div>
                            <div className="session-sidebar-item__pills">
                                {pills.map(pill => (
                                    <span
                                        key={`${workItem.id}-${pill}`}
                                        className="session-pill"
                                    >
                                        {pill}
                                    </span>
                                ))}
                            </div>
                        </button>
                    </li>
                );
            };


        return (
            <Page
                className="absolute-fill session-page"
                orientation={0 /* Orientation.Vertical */}
            >
                <CustomHeader className="bolt-header-with-commandbar">
                    <HeaderTitleArea>
                        <HeaderTitle>{session.name}</HeaderTitle>
                        {hasCompletedTotal && formattedCompletedTotal && (
                            <div className="session-header-total">
                                <span className="session-header-total__label">Completed total: </span>
                                <span className="session-header-total__value">{formattedCompletedTotal}</span>
                            </div>
                        )}
                    </HeaderTitleArea>

                    <div className="session--active-users flex-row flex-justify-end flex-center flex-self-stretch">
                        {activeUsers.map(u => (
                            <Tooltip key={u.tfId} text={u.name}>
                                <div>
                                    <VssPersona
                                        identityDetailsProvider={{
                                            getDisplayName: () => u.name,
                                            getIdentityImageUrl: () =>
                                                u.imageUrl
                                        }}
                                        size="small"
                                    />
                                </div>
                            </Tooltip>
                        ))}
                    </div>

                    <HeaderCommandBar
                        items={
                            [
                                {
                                    id: "action-leave",
                                    important: true,
                                    text: "Leave session",
                                    iconProps: { iconName: "Home" },
                                    onActivate: () => {
                                        leaveSession();
                                    }
                                },
                                (!session.isLegacy && {
                                    id: "action-end",
                                    important: false,
                                    text: "End session",
                                    iconProps: { iconName: "Delete" },
                                    onActivate: () => {
                                        this.props.endSession();
                                    }
                                }) ||
                                    undefined
                            ].filter(x => !!x) as IHeaderCommandBarItem[]
                        }
                    />
                </CustomHeader>

                <div className="page-content page-content-top session-layout">
                    <aside className="session-sidebar">
                        <div className="session-sidebar__scroll custom-scrollbar">
                            {this.renderWorkItemGroup(
                                "Pending Estimates",
                                pendingWorkItems,
                                this.state.pendingCollapsed,
                                this.togglePendingGroup,
                                "All work items are estimated.",
                                workItem => renderSidebarItem(workItem, false)
                            )}
                            {this.renderWorkItemGroup(
                                "Completed Estimates",
                                completedWorkItems,
                                this.state.completedCollapsed,
                                this.toggleCompletedGroup,
                                "No estimates saved yet.",
                                workItem => renderSidebarItem(workItem, true)
                            )}
                        </div>
                    </aside>
                    <section className="session-detail">
                        {!!selectedWorkItem && <WorkItemView users={activeUsers} />}
                        {!selectedWorkItem && (
                            <div className="session-empty-state">
                                <div className="session-empty-state__badge">Select work item</div>
                                <p>Choose a work item on the left to start estimating together.</p>
                            </div>
                        )}
                    </section>
                </div>
            
            </Page>
        );
    }
}

export default connect(
    (state: IState) => {
        return {
            identity: state.init.currentIdentity,
            status: state.session.status,
            session: state.session.session,
            cardSet: state.session.cardSet,
            workItems: state.session.workItems,
            estimates: state.session.estimates,
            selectedWorkItem: state.session.selectedWorkItem,
            activeUsers: getActiveUsers(state),
            canPerformAdminActions: canPerformAdminActions(state)
        };
    },
    Actions
)(Session);
