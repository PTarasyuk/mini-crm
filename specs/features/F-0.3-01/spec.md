# Feature F-0.3-01 Deal pipeline

- NEW moves to QUALIFICATION.
- QUALIFICATION moves to PROPOSAL.
- PROPOSAL moves to WON or LOST.
- PROPOSAL and WON require a positive amount in minor units.
- WON is terminal.
- LOST can reopen to QUALIFICATION with an active company and a reason.
- Unsupported or repeated transitions return 409.
- Invalid company references return 422.
