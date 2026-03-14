import torch
from collections import OrderedDict

class FederatedServer:
    def __init__(self, global_model):
        self.global_model = global_model

    def aggregate(self, client_weights):
        """
        Perform FedAvg aggregation.
        client_weights: list of state_dicts from clients
        """

        avg_weights = OrderedDict()

        # Initialize avg_weights with zeros
        for key in client_weights[0].keys():
            avg_weights[key] = torch.zeros_like(client_weights[0][key])

        # Sum weights
        for weights in client_weights:
            for key in weights.keys():
                avg_weights[key] += weights[key]

        # Divide by number of clients
        for key in avg_weights.keys():
            avg_weights[key] = avg_weights[key] / len(client_weights)

        # Load averaged weights into global model
        self.global_model.load_state_dict(avg_weights)

        return self.global_model.state_dict()