import pandas as pd
from sklearn.preprocessing import LabelEncoder, StandardScaler


def preprocess(train_df, test_df):

    # Drop empty columns
    train_df = train_df.dropna(axis=1, how='all')
    test_df = test_df.dropna(axis=1, how='all')

    # Fill missing values
    train_df = train_df.fillna(0)
    test_df = test_df.fillna(0)

    target_column = "label"

    X_train = train_df.drop(columns=[target_column])
    y_train = train_df[target_column]

    X_test = test_df.drop(columns=[target_column])
    y_test = test_df[target_column]

    # Encode categorical feature columns
    for col in X_train.select_dtypes(include=['object', 'string']).columns:
        le = LabelEncoder()
        X_train[col] = le.fit_transform(X_train[col].astype(str))
        X_test[col] = le.transform(X_test[col].astype(str))

    # ALWAYS encode labels
    le_target = LabelEncoder()
    y_train = le_target.fit_transform(y_train.astype(str))
    y_test = le_target.transform(y_test.astype(str))

    # Scale features
    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test = scaler.transform(X_test)

    return X_train, X_test, y_train, y_test