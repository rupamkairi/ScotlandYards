import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type ColorOption = {
  name: string;
  value: string;
};

type ColorSelectionProps = {
  visible: boolean;
  selectedColor: string;
  availableColors: ColorOption[];
  onColorSelect: (color: string) => void;
  onClose: () => void;
  title?: string;
};

const ColorSelection: React.FC<ColorSelectionProps> = ({
  visible,
  selectedColor,
  availableColors,
  onColorSelect,
  onClose,
  title = "Select Color",
}) => {
  const handleColorSelect = (color: string) => {
    onColorSelect(color);
    onClose();
  };

  const renderColorOption = (color: ColorOption) => (
    <TouchableOpacity
      key={color.value}
      style={[
        styles.colorOption,
        { backgroundColor: color.value },
        selectedColor === color.value && styles.selectedColor,
      ]}
      onPress={() => handleColorSelect(color.value)}
    >
      <Text style={styles.colorText}>{color.name}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>

          <View style={styles.colorGrid}>
            {availableColors.map(renderColorOption)}
          </View>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 25,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 20,
  },
  colorOption: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    margin: 8,
    borderWidth: 3,
    borderColor: "transparent",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedColor: {
    borderColor: "#007AFF",
    borderWidth: 4,
    transform: [{ scale: 1.1 }],
  },
  colorText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
  },
  closeButton: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  closeButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default ColorSelection;
