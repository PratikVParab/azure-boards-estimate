import { Button } from "azure-devops-ui/Button";
import { Icon } from "azure-devops-ui/Icon";
import { VssPersona } from "azure-devops-ui/VssPersona";
import * as React from "react";
import { connect } from "react-redux";
import { Votes } from "../../../components/votes";
import { WorkItemDescription } from "../../../components/workitems/workItemDescription";
import { WorkItemEstimate } from "../../../components/workitems/workItemEstimate";
import { WorkItemHeader } from "../../../components/workitems/workItemHeader";
import { ICard, ICardSet, CardSetType } from "../../../model/cards";
import { IEstimate } from "../../../model/estimate";
import { IIdentity } from "../../../model/identity";
import { IWorkItem } from "../../../model/workitem";
import { IState } from "../../../reducer";
import { commitEstimate, estimate, reveal } from "../sessionActions";
import { CustomEstimate } from "./customEstimate";
import "./workItemView.scss";
import { canPerformAdminActions } from "../selector";
import { IUserInfo } from "../../../model/user";

interface IWorkItemProps {
    identity: IIdentity;
    selectedWorkItem: IWorkItem;
    cardSet: ICardSet;

    /** User's selection */
    selectedCardId: string | null;
    estimates?: IEstimate[];

    revealed: boolean;
    canReveal: boolean;
    showAverage: boolean;
    canPerformAdminActions: boolean;
    users: IUserInfo[]

}

const Actions = {
    estimate,
    reveal,
    commitEstimate

};

class WorkItemView extends React.Component<IWorkItemProps & typeof Actions> {
    render() {
        const {
            canPerformAdminActions,
            cardSet,
            selectedWorkItem,
            selectedCardId,
            estimates,
            canReveal,
            revealed,
            showAverage,
            users
        } = this.props;

        const checkIfIsEqual = () => {
            if (
                revealed &&
                estimates &&
                estimates.length > 0 &&
                estimates.every(
                    (val, _i, arr) => val.cardIdentifier === arr[0].cardIdentifier
                )
            ) {
                return estimates[0].cardIdentifier;
            }

            return null;
        };

        const totalVotes = estimates ? estimates.length : 0;

        return (
            <div className="session-detail-scroll custom-scrollbar">
                <div className="session-detail-card">
                    <header className="session-detail-head">
                        <div className="session-detail-head__tags">
                            {this.getTagPills(selectedWorkItem).map(tag => (
                                <span key={`tag-${tag}`} className="session-pill">
                                    {tag}
                                </span>
                            ))}
                        </div>
                        <div className="session-detail-head__title">
                            <WorkItemHeader workItem={selectedWorkItem} />
                        </div>
                        <div className="session-detail-head__assignee">
                            <span className="session-assignee__label">Assigned to</span>
                            {this.renderAssignee(selectedWorkItem)}
                        </div>
                    </header>

                    <section className="detail-section">
                        <WorkItemDescription workItem={selectedWorkItem} />
                    </section>

                    <section className="detail-section">
                        <div className="detail-section__title">Committed estimate</div>
                        <WorkItemEstimate
                            cardSet={cardSet}
                            estimate={selectedWorkItem.estimate}
                        />
                    </section>

                    <section className="detail-section session-voting">
                        <div className="session-voting__label">
                            <span>Your vote</span>
                            <Icon iconName="Info" />
                        </div>
                        <div className="session-vote-grid">
                            {cardSet &&
                                cardSet.cards.map(card => (
                                    <button
                                        key={card.identifier}
                                        type="button"
                                        className={
                                            card.identifier === selectedCardId
                                                ? "session-vote-option is-selected"
                                                : "session-vote-option"
                                        }
                                        onClick={() => this.doEstimate(card)}
                                        disabled={revealed}
                                    >
                                        <span>{card.identifier}</span>
                                    </button>
                                ))}
                        </div>

                        <div className="session-results">
                            <div className="session-results__title">
                                All votes {totalVotes}/{users.length}
                            </div>
                            <Votes
                                cardSet={cardSet}
                                estimates={estimates || []}
                                revealed={revealed}
                            />
                        </div>
                    </section>

                    {canPerformAdminActions && (
                        <section className="detail-section session-commit">
                            <div className="session-commit__header">
                               {canReveal && (
                                <div>
                                    <div className="detail-section__title">Facilitator actions</div>
                                    <p className="session-commit__description">
                                        Reveal the team votes, then commit the final value
                                        or enter a custom estimate.
                                    </p>
                                </div>
                            )}
                                {canReveal && (
                                    <Button primary onClick={this.doReveal}>
                                        Reveal votes
                                    </Button>
                                )}
                            </div>

                            {revealed && (
                                <>
                                    <div className="session-commit__instruction">
                                        These were the cards selected — choose one to
                                        commit back to the work item:
                                    </div>
                                    <div className="session-commit__grid">
                                        {(estimates || []).map(e => {
                                            const card = cardSet.cards.find(
                                                x => x.identifier === e.cardIdentifier
                                            );
                                            if (!card) {
                                                return null;
                                            }

                                            const colorVariant = this.getCommitCardVariant(card.identifier);

                                            return (
                                                <button
                                                    key={`commit-${e.identity.id}-${card.identifier}`}
                                                    type="button"
                                                    className={`session-commit-card session-commit-card--${colorVariant}`}
                                                    onClick={() => this.doCommitCard(card)}
                                                >
                                                    {card.identifier}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {showAverage && (
                                        <div className="session-commit__average">
                                            <span>Average</span>
                                            <strong>{this.getAverageEstimate()}</strong>
                                        </div>
                                    )}

                                    <div className="session-commit__custom">
                                        <span>Custom value</span>
                                        <CustomEstimate
                                            checkIfIsEqual={checkIfIsEqual}
                                            commitEstimate={this.doCommitValue}
                                        />
                                    </div>
                                </>
                            )}
                        </section>
                    )}
                </div>
            </div>
        );
    }

    private doCommitValue = (value: string | null) => {
        const { commitEstimate } = this.props;
        commitEstimate(value);
    };

    private doReveal = () => {
        this.props.reveal();
    };

    private doEstimate = (card: ICard): void => {
        const {
            estimate,
            identity,
            selectedWorkItem,
            selectedCardId
        } = this.props;

        if (card.identifier === selectedCardId) {
            // Cancel vote
            estimate({
                identity,
                workItemId: selectedWorkItem.id,
                cardIdentifier: null
            });
        } else {
            estimate({
                identity,
                workItemId: selectedWorkItem.id,
                cardIdentifier: card.identifier
            });
        }
    };

    private doCommitCard = (card: ICard): void => {
        const { commitEstimate } = this.props;
        commitEstimate(card.value);
    };

    private renderAssignee(workItem: IWorkItem): JSX.Element {
        const assignee = workItem.AssignedTo;

        if (assignee && assignee.displayName) {
            return (
                <div className="session-assignee__persona">
                    <VssPersona
                        size="small"
                        identityDetailsProvider={{
                            getDisplayName: () => assignee.displayName,
                            getIdentityImageUrl: () => assignee.imageUrl
                        }}
                    />
                    <div className="session-assignee__details">
                        <span className="session-assignee__name">
                            {assignee.displayName}
                        </span>
                        {assignee.uniqueName && (
                            <span className="session-assignee__meta">
                                {assignee.uniqueName}
                            </span>
                        )}
                    </div>
                </div>
            );
        }

        return <span className="session-assignee__fallback">Unassigned</span>;
    }

    private getTagPills(workItem: IWorkItem): string[] {
        const pills = new Set<string>();

        if(workItem.id) {
            pills.add(`#${workItem.id}`);
        }
        
        if (workItem.workItemType) {
            pills.add(workItem.workItemType);
        }

        if (typeof workItem.AreaPath === "string" && workItem.AreaPath.length) {
            const chunks = workItem.AreaPath.split("\\");
            pills.add(chunks[chunks.length - 1]);
        }

        if (typeof workItem.IterationPath === "string" && workItem.IterationPath.length) {
            const segments = workItem.IterationPath.split("\\");
            pills.add(segments[segments.length - 1]);
        }

        if (workItem.Tags) {
            const tagValues = Array.isArray(workItem.Tags)
                ? workItem.Tags
                : typeof workItem.Tags === "string"
                ? workItem.Tags.split(";")
                : [];

            tagValues
                .map(tag => (typeof tag === "string" ? tag.trim() : ""))
                .filter(Boolean)
                .forEach(tag => pills.add(tag));
        }

        return Array.from(pills).slice(0, 4);
    }

    private getAverageEstimate(): string {
        const { estimates, cardSet } = this.props;

        if (!estimates || !estimates.length) {
            return "-";
        }

        const numericEstimates = estimates.filter(
            e => e.cardIdentifier && e.cardIdentifier !== "?"
        );

        if (!numericEstimates.length) {
            return "-";
        }

        const sum = numericEstimates.reduce((total, estimate) => {
            const card = cardSet.cards.find(
                x => x.identifier === estimate.cardIdentifier
            );

            if (card && card.value !== null && card.value !== undefined) {
                const parsed = parseFloat(card.value.toString());
                if (!isNaN(parsed)) {
                    return total + parsed;
                }
            }

            return total;
        }, 0);

        const average = sum / numericEstimates.length;
        return Number.isFinite(average) ? average.toFixed(1) : "-";
    }

    private getCommitCardVariant(identifier: string | undefined): string {
        if (!identifier) {
            return "default";
        }

        const key = identifier.toString().trim().toLowerCase();

        if (key === "?" || key === "coffee" || key === "☕") {
            return "wildcard";
        }

        const palette = ["one", "two", "three", "four", "five", "six"];
        const hash = key
            .split("")
            .reduce((acc, char) => acc + char.charCodeAt(0), 0);

        return palette[hash % palette.length];
    }
}

export default connect(
    (state: IState) => {
        const { session } = state;

        const estimates = session.estimates[session.selectedWorkItem!.id];

        const admin = canPerformAdminActions(state);

        return {
            identity: state.init.currentIdentity!,
            cardSet: session.cardSet!,
            selectedWorkItem: session.selectedWorkItem!,
            estimates,
            revealed: session.revealed,
            showAverage: session.cardSet!.type === CardSetType.Numeric,
            canReveal:
                admin && !session.revealed && estimates && estimates.length > 0,
            selectedCardId:
                state.session.ownEstimate &&
                state.session.ownEstimate.cardIdentifier,
            canPerformAdminActions: admin
        };
    },
    Actions
)(WorkItemView);
