import "./vote.scss";
import * as React from "react";
import { ICard } from "../../model/cards";
import { IIdentity } from "../../model/identity";
import { VssPersona } from "azure-devops-ui/VssPersona";
import { Tooltip } from "azure-devops-ui/TooltipEx";

export interface IVoteProps {
    identity: IIdentity;

    card?: ICard;

    revealed: boolean;
}

export class Vote extends React.Component<IVoteProps> {
    render(): JSX.Element {
        const { identity, card, revealed } = this.props;
        const displayValue = revealed
            ? card && card.identifier ? card.identifier : "—"
            : "…";

        return (
            <div className="vote-entry">
                <div className={revealed ? "vote-entry__card is-revealed" : "vote-entry__card"}>
                    {displayValue}
                </div>
                <div className="vote-entry__meta">
                    <Tooltip text={identity.displayName}>
                        <div>
                            <VssPersona
                                identityDetailsProvider={{
                                    getDisplayName: () => identity.displayName,
                                    getIdentityImageUrl: () => identity.imageUrl
                                }}
                                size="small"
                            />
                        </div>
                    </Tooltip>
                </div>
            </div>
        );
    }
}
