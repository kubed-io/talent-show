MAX_RENEWALS = 3
DAILY_FEE = 0.25
LOAN_DAYS = 14


def renew(loan):
    if loan.renewals >= MAX_RENEWALS:
        raise ValueError("no more renewals")
    loan.renewals += 1
