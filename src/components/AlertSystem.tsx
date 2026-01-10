import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export type AlertType =
  | "caught"
  | "revelation"
  | "ticket_exhaustion"
  | "game_over"
  | "warning"
  | "error"
  | "success"
  | "info";

export type AlertData = {
  id: string;
  type: AlertType;
  title: string;
  message: string;
  duration?: number; // Auto-dismiss after ms (0 = no auto-dismiss)
  actions?: AlertAction[];
  timestamp: Date;
};

export type AlertAction = {
  id: string;
  label: string;
  style?: "default" | "cancel" | "destructive";
  onPress: () => void;
};

type AlertSystemProps = {
  alerts: AlertData[];
  onAlertDismiss: (alertId: string) => void;
  onAlertAction: (alertId: string, actionId: string) => void;
};

const AlertSystem: React.FC<AlertSystemProps> = ({
  alerts,
  onAlertDismiss,
  onAlertAction,
}) => {
  const [visibleAlerts, setVisibleAlerts] = useState<AlertData[]>([]);
  const [modalAlert, setModalAlert] = useState<AlertData | null>(null);

  useEffect(() => {
    // Separate modal alerts from toast alerts
    const modalTypes: AlertType[] = ["caught", "game_over", "error"];
    const newModalAlert = alerts.find((alert) =>
      modalTypes.includes(alert.type)
    );
    const newToastAlerts = alerts.filter(
      (alert) => !modalTypes.includes(alert.type)
    );

    setModalAlert(newModalAlert || null);
    setVisibleAlerts(newToastAlerts);
  }, [alerts]);

  const getAlertConfig = (type: AlertType) => {
    const configs = {
      caught: {
        icon: "warning",
        color: "#FF3B30",
        backgroundColor: "#fff5f5",
        borderColor: "#FF3B30",
      },
      revelation: {
        icon: "eye",
        color: "#007AFF",
        backgroundColor: "#f0f8ff",
        borderColor: "#007AFF",
      },
      ticket_exhaustion: {
        icon: "alert-circle",
        color: "#FF9500",
        backgroundColor: "#fff8f0",
        borderColor: "#FF9500",
      },
      game_over: {
        icon: "trophy",
        color: "#34C759",
        backgroundColor: "#f0fff4",
        borderColor: "#34C759",
      },
      warning: {
        icon: "warning",
        color: "#FF9500",
        backgroundColor: "#fff8f0",
        borderColor: "#FF9500",
      },
      error: {
        icon: "close-circle",
        color: "#FF3B30",
        backgroundColor: "#fff5f5",
        borderColor: "#FF3B30",
      },
      success: {
        icon: "checkmark-circle",
        color: "#34C759",
        backgroundColor: "#f0fff4",
        borderColor: "#34C759",
      },
      info: {
        icon: "information-circle",
        color: "#007AFF",
        backgroundColor: "#f0f8ff",
        borderColor: "#007AFF",
      },
    };

    return configs[type] || configs.info;
  };

  const renderToastAlert = (alert: AlertData) => {
    const config = getAlertConfig(alert.type);
    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(-100)).current;

    useEffect(() => {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss if duration is set
      if (alert.duration && alert.duration > 0) {
        const timer = setTimeout(() => {
          handleDismiss(alert.id);
        }, alert.duration);
        return () => clearTimeout(timer);
      }
    }, [alert.id, alert.duration]);

    const handleDismiss = (alertId: string) => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onAlertDismiss(alertId);
      });
    };

    return (
      <Animated.View
        key={alert.id}
        style={[
          styles.toastAlert,
          {
            backgroundColor: config.backgroundColor,
            borderColor: config.borderColor,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.toastContent}>
          <View style={styles.toastHeader}>
            <Ionicons
              name={config.icon as any}
              size={20}
              color={config.color}
            />
            <Text style={[styles.toastTitle, { color: config.color }]}>
              {alert.title}
            </Text>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => handleDismiss(alert.id)}
            >
              <Ionicons name="close" size={16} color="#666" />
            </TouchableOpacity>
          </View>

          <Text style={styles.toastMessage}>{alert.message}</Text>

          {alert.actions && alert.actions.length > 0 && (
            <View style={styles.toastActions}>
              {alert.actions.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  style={[
                    styles.toastAction,
                    action.style === "destructive" && styles.destructiveAction,
                    action.style === "cancel" && styles.cancelAction,
                  ]}
                  onPress={() => {
                    onAlertAction(alert.id, action.id);
                    handleDismiss(alert.id);
                  }}
                >
                  <Text
                    style={[
                      styles.toastActionText,
                      action.style === "destructive" &&
                        styles.destructiveActionText,
                      action.style === "cancel" && styles.cancelActionText,
                    ]}
                  >
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  const renderModalAlert = () => {
    if (!modalAlert) return null;

    const config = getAlertConfig(modalAlert.type);
    const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
    const opacityAnim = React.useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }, []);

    const handleDismiss = () => {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onAlertDismiss(modalAlert.id);
        setModalAlert(null);
      });
    };

    const handleAction = (actionId: string) => {
      onAlertAction(modalAlert.id, actionId);
      handleDismiss();
    };

    return (
      <Modal
        visible={true}
        animationType="fade"
        transparent={true}
        onRequestClose={handleDismiss}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                backgroundColor: config.backgroundColor,
                borderColor: config.borderColor,
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalIconContainer}>
                <Ionicons
                  name={config.icon as any}
                  size={40}
                  color={config.color}
                />
              </View>

              <Text style={[styles.modalTitle, { color: config.color }]}>
                {modalAlert.title}
              </Text>
            </View>

            <Text style={styles.modalMessage}>{modalAlert.message}</Text>

            {modalAlert.actions && modalAlert.actions.length > 0 && (
              <View style={styles.modalActions}>
                {modalAlert.actions.map((action) => (
                  <TouchableOpacity
                    key={action.id}
                    style={[
                      styles.modalAction,
                      action.style === "destructive" &&
                        styles.destructiveModalAction,
                      action.style === "cancel" && styles.cancelModalAction,
                      action.style === "default" && styles.defaultModalAction,
                    ]}
                    onPress={() => handleAction(action.id)}
                  >
                    <Text
                      style={[
                        styles.modalActionText,
                        action.style === "destructive" &&
                          styles.destructiveModalActionText,
                        action.style === "cancel" &&
                          styles.cancelModalActionText,
                        action.style === "default" &&
                          styles.defaultModalActionText,
                      ]}
                    >
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </Animated.View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Toast Alerts */}
      <View style={styles.toastContainer}>
        {visibleAlerts.map(renderToastAlert)}
      </View>

      {/* Modal Alert */}
      {renderModalAlert()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  toastContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    zIndex: 1001,
  },
  toastAlert: {
    borderRadius: 10,
    borderWidth: 2,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toastContent: {
    flex: 1,
  },
  toastHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  toastTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  toastMessage: {
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
    marginBottom: 10,
  },
  toastActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  toastAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 8,
    backgroundColor: "#007AFF",
  },
  destructiveAction: {
    backgroundColor: "#FF3B30",
  },
  cancelAction: {
    backgroundColor: "#ccc",
  },
  toastActionText: {
    fontSize: 12,
    color: "white",
    fontWeight: "bold",
  },
  destructiveActionText: {
    color: "white",
  },
  cancelActionText: {
    color: "#333",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 15,
    padding: 25,
    width: "90%",
    maxWidth: 400,
    borderWidth: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: 20,
  },
  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    borderWidth: 2,
    borderColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 25,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalAction: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: "center",
  },
  defaultModalAction: {
    backgroundColor: "#007AFF",
  },
  destructiveModalAction: {
    backgroundColor: "#FF3B30",
  },
  cancelModalAction: {
    backgroundColor: "#ccc",
  },
  modalActionText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  defaultModalActionText: {
    color: "white",
  },
  destructiveModalActionText: {
    color: "white",
  },
  cancelModalActionText: {
    color: "#333",
  },
});

// Alert Manager Hook
export const useAlertManager = () => {
  const [alerts, setAlerts] = useState<AlertData[]>([]);

  const addAlert = (
    type: AlertType,
    title: string,
    message: string,
    options?: {
      duration?: number;
      actions?: AlertAction[];
    }
  ) => {
    const alert: AlertData = {
      id: Date.now().toString(),
      type,
      title,
      message,
      duration: options?.duration,
      actions: options?.actions,
      timestamp: new Date(),
    };

    setAlerts((prev) => [...prev, alert]);
    return alert.id;
  };

  const dismissAlert = (alertId: string) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
  };

  const handleAlertAction = (alertId: string, actionId: string) => {
    const alert = alerts.find((a) => a.id === alertId);
    const action = alert?.actions?.find((a) => a.id === actionId);

    if (action) {
      action.onPress();
    }
  };

  const clearAlerts = () => {
    setAlerts([]);
  };

  // Convenience methods
  const showCaughtAlert = (detectiveName: string, mrxStation: number) => {
    return addAlert(
      "caught",
      "Mr X Caught!",
      `${detectiveName} has caught Mr X at station ${mrxStation}!`,
      {
        duration: 0,
        actions: [
          {
            id: "view_game",
            label: "View Game",
            style: "default",
            onPress: () => console.log("View game"),
          },
          {
            id: "new_game",
            label: "New Game",
            style: "default",
            onPress: () => console.log("Start new game"),
          },
        ],
      }
    );
  };

  const showRevelationAlert = (round: number, station: number) => {
    return addAlert(
      "revelation",
      "Mr X Revealed!",
      `Mr X position revealed at station ${station} in round ${round}`,
      { duration: 5000 }
    );
  };

  const showTicketExhaustionAlert = (
    playerName: string,
    transportType: string
  ) => {
    return addAlert(
      "ticket_exhaustion",
      "No Tickets Left",
      `${playerName} has no more ${transportType} tickets`,
      { duration: 3000 }
    );
  };

  const showGameOverAlert = (winner: "mrx" | "detectives") => {
    return addAlert(
      "game_over",
      "Game Over!",
      winner === "mrx" ? "Mr X has escaped!" : "Detectives win!",
      {
        duration: 0,
        actions: [
          {
            id: "review",
            label: "Review Game",
            style: "default",
            onPress: () => console.log("Review game"),
          },
          {
            id: "new_game",
            label: "New Game",
            style: "default",
            onPress: () => console.log("Start new game"),
          },
        ],
      }
    );
  };

  return {
    alerts,
    addAlert,
    dismissAlert,
    handleAlertAction,
    clearAlerts,
    showCaughtAlert,
    showRevelationAlert,
    showTicketExhaustionAlert,
    showGameOverAlert,
  };
};

export default AlertSystem;
