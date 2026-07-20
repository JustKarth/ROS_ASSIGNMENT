import random

import rclpy
from rclpy.node import Node

from std_msgs.msg import Float32

from gui_interface.topics import TOPIC_SENSOR_TEMPERATURE


class TemperaturePublisher(Node):

    def __init__(self):
        super().__init__("temperature_publisher")


        self.publisher = self.create_publisher(
            Float32,
            TOPIC_SENSOR_TEMPERATURE,
            10
        )

        self.timer = self.create_timer(
            1.0,
            self.publish_temperature
        )

        self.get_logger().info("Temperature publisher started.")

    def publish_temperature(self):
        temperature = random.uniform(20.0, 35.0)

        message = Float32()
        message.data = temperature

        self.publisher.publish(message)

        self.get_logger().info(
            f"Published temperature: {temperature:.2f} °C"
        )


def main(args=None):
    rclpy.init(args=args)

    node = TemperaturePublisher()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()